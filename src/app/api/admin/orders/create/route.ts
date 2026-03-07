import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const BUFFER_PERCENTAGE = 0.15;

/** Round to 2 decimal places to avoid floating point issues */
function round2(n: number): number {
    return Math.round(n * 100) / 100;
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.role || session.user.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { userId: rawUserId, items, deliverySlotId: rawDeliverySlotId, note, paymentMethod, paymentReceived, isPos } = body as {
            userId?: unknown;
            items?: Array<{ productId: number; qty: number }>;
            deliverySlotId?: number | null;
            note?: string | null;
            paymentMethod?: string | null;
            paymentReceived?: number | null;
            isPos?: boolean;
        };

        const userId = Number(rawUserId);
        if (!Number.isInteger(userId) || userId <= 0) {
            return NextResponse.json({ error: 'กรุณาเลือกลูกค้า' }, { status: 400 });
        }

        const targetUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, type: true },
        });
        if (!targetUser) {
            return NextResponse.json({ error: 'ไม่พบข้อมูลลูกค้า' }, { status: 404 });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: 'กรุณาเพิ่มสินค้าอย่างน้อย 1 รายการ' }, { status: 400 });
        }

        const deliverySlotId = rawDeliverySlotId ? Number(rawDeliverySlotId) : null;
        if (!isPos && (!deliverySlotId || deliverySlotId <= 0)) {
            return NextResponse.json({ error: 'กรุณาเลือกรอบจัดส่ง' }, { status: 400 });
        }

        // --- Sequential Order Number (prevents collision) ---
        const prefix = isPos ? 'POS' : 'FF';
        const now = new Date();
        const dateStr = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
        
        // Count today's orders for sequential numbering
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date(now);
        todayEnd.setHours(23, 59, 59, 999);
        
        const todayOrderCount = await prisma.order.count({
            where: {
                created_at: { gte: todayStart, lte: todayEnd },
                order_number: { startsWith: `${prefix}-` }
            }
        });
        const seq = String(todayOrderCount + 1).padStart(4, '0');
        const orderNumber = `${prefix}-${dateStr}-${seq}`;

        // --- Validate items & build qty map ---
        const qtyByProductId = new Map<number, number>();
        for (const raw of items) {
            const productId = Number(raw?.productId);
            const qty = Number(raw?.qty);
            if (!Number.isInteger(productId) || productId <= 0) {
                return NextResponse.json({ error: 'รหัสสินค้าไม่ถูกต้อง' }, { status: 400 });
            }
            if (!Number.isFinite(qty) || qty <= 0 || qty > 999) {
                return NextResponse.json({ error: `จำนวนสินค้าไม่ถูกต้อง (${qty})` }, { status: 400 });
            }
            qtyByProductId.set(productId, round2((qtyByProductId.get(productId) ?? 0) + qty));
        }

        const productIds = Array.from(qtyByProductId.keys());
        const products = await (prisma.product.findMany as any)({
            where: { id: { in: productIds } },
            select: { id: true, base_price: true, wholesale_price: true, sale_type: true },
        });

        if (products.length !== productIds.length) {
            const found = new Set(products.map((p: any) => p.id));
            const missingIds = productIds.filter(id => !found.has(id));
            return NextResponse.json({ error: `ไม่พบสินค้า ID: ${missingIds.join(', ')}` }, { status: 400 });
        }

        // --- Calculate prices from DB (never trust frontend prices) ---
        const isWholesale = targetUser.type === 'business';
        const unitPriceById = new Map<number, number>(
            products.map((p: any) => {
                const unitPrice = isWholesale && p.wholesale_price != null ? p.wholesale_price : p.base_price;
                return [p.id, Number(unitPrice)] as [number, number];
            })
        );
        const estimatedTotal = round2(productIds.reduce((sum: number, productId: number) => {
            const qty = qtyByProductId.get(productId) ?? 0;
            const unitPrice = unitPriceById.get(productId) ?? 0;
            return sum + round2(unitPrice * qty);
        }, 0));

        const deliveryFee = isPos ? 0 : (estimatedTotal >= 500 ? 0 : 50);
        const bufferAmount = isPos ? 0 : Math.ceil(estimatedTotal * BUFFER_PERCENTAGE);

        const slotId = deliverySlotId ? (await prisma.deliverySlot.findFirst({
            where: { id: deliverySlotId, is_active: true },
            select: { id: true },
        }))?.id : null;

        if (!isPos && !slotId) {
            return NextResponse.json({ error: 'รอบจัดส่งไม่ถูกต้อง' }, { status: 400 });
        }

        // --- Create order + stock deduction in a single transaction ---
        const order = await prisma.$transaction(async (tx) => {
            // 1. Create the order
            const newOrder = await tx.order.create({
                data: {
                    order_number: orderNumber,
                    user: { connect: { id: userId } },
                    status: isPos ? 'COMPLETED' : 'PENDING',
                    delivery_slot: slotId ? { connect: { id: slotId } } : undefined,
                    estimated_total: estimatedTotal,
                    final_total: isPos ? estimatedTotal : null,
                    delivery_fee: deliveryFee,
                    buffer_amount: bufferAmount,
                    note: note || null,
                    payment_method: paymentMethod || null,
                    payment_received: paymentReceived != null ? round2(Number(paymentReceived)) : null,
                    items: {
                        create: productIds.map(productId => ({
                            product: { connect: { id: productId } },
                            ordered_qty: qtyByProductId.get(productId) ?? 0,
                            unit_price: unitPriceById.get(productId) ?? 0,
                        })),
                    },
                } as any,
            });

            // 2. Deduct stock immediately for POS orders (FIFO by expiry date)
            if (isPos) {
                for (const productId of productIds) {
                    const qty = qtyByProductId.get(productId) ?? 0;
                    
                    // Use raw query with FOR UPDATE to prevent race conditions
                    const inventoryRecords = await (tx as any).$queryRaw`
                        SELECT id, quantity FROM "Inventory" 
                        WHERE "product_id" = ${productId} AND quantity > 0
                        ORDER BY "expiry_date" ASC, id ASC
                        FOR UPDATE
                    `;

                    let remaining = qty;
                    for (const inv of inventoryRecords as any[]) {
                        if (remaining <= 0) break;
                        const deductAmount = Math.min(inv.quantity, remaining);
                        await tx.inventory.update({
                            where: { id: inv.id },
                            data: { quantity: { decrement: deductAmount } }
                        });
                        remaining = round2(remaining - deductAmount);
                    }
                }
            }

            return newOrder;
        });

        return NextResponse.json({ success: true, orderId: order.id, orderNumber: order.order_number });
    } catch (error: any) {
        // Handle unique constraint violation (order number collision)
        if (error?.code === 'P2002') {
            return NextResponse.json({ error: 'เลขที่ออเดอร์ซ้ำ กรุณาลองใหม่อีกครั้ง' }, { status: 409 });
        }
        console.error('Create admin order error:', error);
        return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการสร้างออเดอร์' }, { status: 500 });
    }
}
