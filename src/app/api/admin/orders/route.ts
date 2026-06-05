import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET all orders (for Admin/OPS)
export async function GET(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.role || !['ADMIN', 'OPS', 'DRIVER'].includes(session.user.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const where: any = {};
    if (status && status !== 'ALL') {
        where.status = status;
    }

    const orders = await prisma.order.findMany({
        where,
        include: {
            user: { select: { id: true, name: true, username: true } },
            items: { include: { product: true } },
            delivery_slot: true,
        },
        orderBy: { created_at: 'desc' },
    });

    return NextResponse.json(orders);
}

// DELETE: clear all orders (ADMIN only) - use confirm=1 to avoid accidents
export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.role || session.user.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    if (searchParams.get('confirm') !== '1') {
        return NextResponse.json(
            {
                error: 'Missing confirmation. Call DELETE /api/admin/orders?confirm=1 to clear all orders.',
            },
            { status: 400 }
        );
    }

    const [deletedItems, deletedOrders] = await prisma.$transaction([
        prisma.orderItem.deleteMany({}),
        prisma.order.deleteMany({}),
    ]);

    return NextResponse.json({
        success: true,
        deletedOrderItems: deletedItems.count,
        deletedOrders: deletedOrders.count,
    });
}

// PATCH: update order status
export async function PATCH(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.role || !['ADMIN', 'OPS', 'DRIVER'].includes(session.user.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { orderId, status, driverPhone, confirmPayment, paymentReceived } = body;

    if (!orderId) {
        return NextResponse.json({ error: 'Missing orderId' }, { status: 400 });
    }

    // Handle payment confirmation for TRANSFER orders separately
    if (confirmPayment) {
        const amount = Number(paymentReceived);
        if (!Number.isFinite(amount) || amount <= 0) {
            return NextResponse.json({ error: 'กรุณาระบุจำนวนเงินที่รับโอน' }, { status: 400 });
        }
        const confirmed = await prisma.order.update({
            where: { id: orderId },
            data: { payment_received: Math.round(amount * 100) / 100 },
            include: {
                user: { select: { id: true, name: true, username: true } },
                items: { include: { product: true } },
                delivery_slot: true,
            },
        });
        return NextResponse.json(confirmed);
    }

    if (!status) {
        return NextResponse.json({ error: 'Missing status' }, { status: 400 });
    }

    const updateData: any = { status };
    if (driverPhone) updateData.driver_phone = driverPhone;

    // Get current order state to check for status change
    const oldOrder = await prisma.order.findUnique({ where: { id: orderId } });
    if (!oldOrder) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    // Deduct stock if status is changing to COMPLETED
    if (status === 'COMPLETED' && oldOrder.status !== 'COMPLETED') {
        const items = await prisma.orderItem.findMany({
            where: { order_id: orderId },
            include: { product: true }
        });

        // Use interactive transaction for deduction
        await prisma.$transaction(async (tx) => {
            for (const item of items) {
                const amountToDeduct = item.product.sale_type === 'per_weight'
                    ? (item.actual_weight || item.ordered_qty)
                    : item.ordered_qty;

                let remainingDeduction = amountToDeduct;
                const inventoryRecords = await tx.inventory.findMany({
                    where: { product_id: item.product_id, quantity: { gt: 0 } },
                    orderBy: [{ expiry_date: 'asc' }, { id: 'asc' }]
                });

                for (const inv of inventoryRecords) {
                    if (remainingDeduction <= 0) break;
                    const deductFromThis = Math.min(inv.quantity, remainingDeduction);
                    await tx.inventory.update({
                        where: { id: inv.id },
                        data: { quantity: { decrement: deductFromThis } }
                    });
                    remainingDeduction -= deductFromThis;
                }
            }
        });
    }

    // If moving to ADJUSTMENT, calculate final_total from items
    if (status === 'ADJUSTMENT' || status === 'DELIVERING' || status === 'COMPLETED') {
        const items = await prisma.orderItem.findMany({
            where: { order_id: orderId },
        });

        const finalTotal = Math.round(items.reduce((sum, item) => {
            return sum + (item.final_price ?? Math.round(item.ordered_qty * item.unit_price * 100) / 100);
        }, 0) * 100) / 100;

        updateData.final_total = finalTotal;

        // Calculate refund
        const totalPaid = oldOrder.estimated_total + oldOrder.delivery_fee + oldOrder.buffer_amount;
        const totalActual = finalTotal + oldOrder.delivery_fee;
        updateData.refund_amount = Math.max(0, totalPaid - totalActual);
    }

    const updated = await prisma.order.update({
        where: { id: orderId },
        data: updateData,
        include: {
            user: { select: { id: true, name: true, username: true } },
            items: { include: { product: true } },
            delivery_slot: true,
        },
    });

    return NextResponse.json(updated);
}
