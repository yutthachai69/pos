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
    const { orderId, status, driverPhone } = body;

    if (!orderId || !status) {
        return NextResponse.json({ error: 'Missing orderId or status' }, { status: 400 });
    }

    const updateData: any = { status };
    if (driverPhone) updateData.driver_phone = driverPhone;

    // If moving to ADJUSTMENT, calculate final_total from items
    if (status === 'ADJUSTMENT' || status === 'DELIVERING' || status === 'COMPLETED') {
        const items = await prisma.orderItem.findMany({
            where: { order_id: orderId },
        });

        const finalTotal = items.reduce((sum, item) => {
            return sum + (item.final_price ?? (item.ordered_qty * item.unit_price));
        }, 0);

        updateData.final_total = finalTotal;

        // Calculate refund
        const order = await prisma.order.findUnique({ where: { id: orderId } });
        if (order) {
            const totalPaid = order.estimated_total + order.delivery_fee + order.buffer_amount;
            const totalActual = finalTotal + order.delivery_fee;
            updateData.refund_amount = Math.max(0, totalPaid - totalActual);
        }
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
