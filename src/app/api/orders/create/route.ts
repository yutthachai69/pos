import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { BUFFER_PERCENTAGE, FREE_DELIVERY_THRESHOLD, DELIVERY_FEE } from '@/lib/constants';

function parseHmsToMinutes(hms: string): number | null {
    const parts = hms.split(':').map(Number);
    if (parts.length < 2 || parts.some(n => Number.isNaN(n))) return null;
    const [h, m, s] = [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
    if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null;
    return h * 60 + m;
}

function getStartOfToday(d: Date) {
    const start = new Date(d);
    start.setHours(0, 0, 0, 0);
    return start;
}

function getEndOfToday(d: Date) {
    const end = new Date(d);
    end.setHours(24, 0, 0, 0);
    return end;
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
        where: { username: session.user.email },
    });

    if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await request.json();
    const { items, deliverySlotId: rawDeliverySlotId, note } = body as {
        items?: Array<{ productId: number; qty: number }>;
        deliverySlotId?: number | null;
        note?: string | null;
    };

    if (!Array.isArray(items) || items.length === 0) {
        return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    const deliverySlotId = Number(rawDeliverySlotId);
    if (!Number.isInteger(deliverySlotId) || deliverySlotId <= 0) {
        return NextResponse.json({ error: 'Delivery slot is required' }, { status: 400 });
    }

    // Normalize & validate items (server-trust only productId/qty)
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
        select: { id: true, name: true, base_price: true, wholesale_price: true },
    });

    if (products.length !== productIds.length) {
        const found = new Set(products.map(p => p.id));
        const missingIds = productIds.filter(id => !found.has(id));
        console.log('[DEBUG] Products missing validation failed. Missing IDs:', missingIds);
        return NextResponse.json({ error: `Product not found: ${missingIds.join(', ')}` }, { status: 400 });
    }

    // Generate order number
    const now = new Date();
    const dateStr = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const random = String(Math.floor(Math.random() * 9000) + 1000);
    const orderNumber = `FF-${dateStr}-${random}`;

    // Delivery slot validation (cutoff + capacity)
    const slot = await prisma.deliverySlot.findFirst({
        where: { id: deliverySlotId, is_active: true },
        select: { id: true, name: true, cutoff_time: true, order_limit: true },
    });

    if (!slot) {
        console.log('[DEBUG] Invalid or inactive delivery slot validation failed for ID:', deliverySlotId);
        return NextResponse.json({ error: 'Invalid delivery slot' }, { status: 400 });
    }

    const cutoffMinutes = parseHmsToMinutes(slot.cutoff_time);
    if (cutoffMinutes != null) {
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        if (nowMinutes >= cutoffMinutes) {
            console.log('[DEBUG] Cutoff time validation failed. Now:', nowMinutes, 'Cutoff:', cutoffMinutes);
            return NextResponse.json(
                { error: `รอบส่ง ${slot.name} ปิดรับออเดอร์แล้ว (ตัดรอบ ${slot.cutoff_time})` },
                { status: 400 }
            );
        }
    }

    const start = getStartOfToday(now);
    const end = getEndOfToday(now);

    // best-effort: enforce order_limit for today's created orders in this slot
    const createdTodayCount = await prisma.order.count({
        where: { delivery_slot_id: slot.id, created_at: { gte: start, lt: end } },
    });
    if (createdTodayCount >= slot.order_limit) {
        console.log('[DEBUG] Order limit validation failed. Count:', createdTodayCount, 'Limit:', slot.order_limit);
        return NextResponse.json({ error: 'รอบส่งนี้เต็มแล้ว กรุณาเลือกรอบอื่น' }, { status: 400 });
    }

    const isWholesale = user.type === 'business';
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

    const deliveryFee = estimatedTotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const bufferAmount = Math.ceil(estimatedTotal * BUFFER_PERCENTAGE);

    // Create order in database
    const order = await prisma.order.create({
        data: {
            order_number: orderNumber,
            user: { connect: { id: user.id } },
            status: 'PENDING',
            delivery_slot: { connect: { id: slot.id } },
            estimated_total: estimatedTotal,
            delivery_fee: deliveryFee,
            buffer_amount: bufferAmount,
            note: note || null,
            items: {
                create: productIds.map(productId => ({
                    product: { connect: { id: productId } },
                    ordered_qty: qtyByProductId.get(productId) ?? 0,
                    unit_price: unitPriceById.get(productId) ?? 0,
                })),
            },
        },
        include: {
            items: { include: { product: true } },
            delivery_slot: true,
        },
    });

    return NextResponse.json(order, { status: 201 });
}
