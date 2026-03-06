import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const BUFFER_PERCENTAGE = 0.15;

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.role || session.user.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { userId: rawUserId, items, deliverySlotId: rawDeliverySlotId, note } = body as {
            userId?: unknown;
            items?: Array<{ productId: number; qty: number }>;
            deliverySlotId?: number | null;
            note?: string | null;
        };

        const userId = Number(rawUserId);
        if (!Number.isInteger(userId) || userId <= 0) {
            return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
        }

        const targetUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, type: true },
        });
        if (!targetUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: 'Order must contain at least one item' }, { status: 400 });
        }

        const deliverySlotId = Number(rawDeliverySlotId);
        if (!Number.isInteger(deliverySlotId) || deliverySlotId <= 0) {
            return NextResponse.json({ error: 'Delivery slot is required' }, { status: 400 });
        }

        // Generate order number
        const now = new Date();
        const dateStr = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
        const random = String(Math.floor(Math.random() * 9000) + 1000);
        const orderNumber = `FF-${dateStr}-${random}`;

        const qtyByProductId = new Map<number, number>();
        for (const raw of items) {
            const productId = Number(raw?.productId);
            const qty = Number(raw?.qty);
            if (!Number.isInteger(productId) || productId <= 0) {
                return NextResponse.json({ error: 'Invalid productId' }, { status: 400 });
            }
            if (!Number.isFinite(qty) || !Number.isInteger(qty) || qty <= 0 || qty > 999) {
                return NextResponse.json({ error: 'Invalid qty' }, { status: 400 });
            }
            qtyByProductId.set(productId, (qtyByProductId.get(productId) ?? 0) + qty);
        }

        const productIds = Array.from(qtyByProductId.keys());
        const products = await prisma.product.findMany({
            where: { id: { in: productIds } },
            select: { id: true, base_price: true, wholesale_price: true },
        });

        if (products.length !== productIds.length) {
            const found = new Set(products.map(p => p.id));
            const missingIds = productIds.filter(id => !found.has(id));
            return NextResponse.json({ error: `Product not found: ${missingIds.join(', ')}` }, { status: 400 });
        }

        const isWholesale = targetUser.type === 'business';
        const unitPriceById = new Map(
            products.map(p => {
                const unitPrice = isWholesale && p.wholesale_price != null ? p.wholesale_price : p.base_price;
                return [p.id, unitPrice] as const;
            })
        );
        const estimatedTotal = productIds.reduce((sum, productId) => {
            const qty = qtyByProductId.get(productId) ?? 0;
            const unitPrice = unitPriceById.get(productId) ?? 0;
            return sum + unitPrice * qty;
        }, 0);

        const deliveryFee = estimatedTotal >= 500 ? 0 : 50;
        const bufferAmount = Math.ceil(estimatedTotal * BUFFER_PERCENTAGE);

        const slot = await prisma.deliverySlot.findFirst({
            where: { id: deliverySlotId, is_active: true },
            select: { id: true },
        });
        if (!slot) {
            return NextResponse.json({ error: 'Invalid delivery slot' }, { status: 400 });
        }

        // Create order in database
        const order = await prisma.order.create({
            data: {
                order_number: orderNumber,
                user_id: userId,
                status: 'PENDING',
                delivery_slot_id: slot.id,
                estimated_total: estimatedTotal,
                delivery_fee: deliveryFee,
                buffer_amount: bufferAmount,
                note: note || null,
                items: {
                    create: productIds.map(productId => ({
                        product_id: productId,
                        ordered_qty: qtyByProductId.get(productId) ?? 0,
                        unit_price: unitPriceById.get(productId) ?? 0,
                    })),
                },
            },
        });

        return NextResponse.json({ success: true, orderId: order.id, orderNumber: order.order_number });
    } catch (error) {
        console.error('Create admin order error:', error);
        return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
    }
}
