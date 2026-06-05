import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

// PATCH: update item weight and final price
export async function PATCH(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.role || !['ADMIN', 'OPS', 'DRIVER'].includes(session.user.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { itemId: rawItemId, actualWeight: rawActualWeight, note, adjustmentReason } = body as {
        itemId?: unknown;
        actualWeight?: unknown;
        note?: unknown;
        adjustmentReason?: unknown;
    };

    const itemId = Number(rawItemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
        return NextResponse.json({ error: 'Missing itemId' }, { status: 400 });
    }

    const actualWeight =
        rawActualWeight === null || rawActualWeight === undefined ? rawActualWeight : Number(rawActualWeight);

    // Get the item to calculate final price
    const item = await prisma.orderItem.findUnique({
        where: { id: itemId },
        include: {
            product: { select: { id: true, sale_type: true, min_weight: true, max_weight: true } },
        },
    });
    if (!item) {
        return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const unitPrice = item.unit_price;
    const saleType = item.product.sale_type;

    const weightProvided = actualWeight !== undefined && actualWeight !== null;
    if (saleType === 'per_weight') {
        if (!weightProvided || !isFiniteNumber(actualWeight)) {
            return NextResponse.json({ error: 'actualWeight is required for per_weight items' }, { status: 400 });
        }
        if (actualWeight <= 0 || actualWeight > 1000) {
            return NextResponse.json({ error: 'Invalid actualWeight' }, { status: 400 });
        }

        // Guardrails against obvious input mistakes (use product min/max if available)
        if (item.product.max_weight != null) {
            const expectedMax = item.product.max_weight * item.ordered_qty;
            if (actualWeight > expectedMax * 1.5) {
                return NextResponse.json({ error: 'actualWeight is too high for this item' }, { status: 400 });
            }
        }
        if (item.product.min_weight != null) {
            const expectedMin = item.product.min_weight * item.ordered_qty;
            if (actualWeight < expectedMin * 0.5) {
                return NextResponse.json({ error: 'actualWeight is too low for this item' }, { status: 400 });
            }
        }
    } else {
        // per_pack: weight is optional and does not affect final price
        if (weightProvided && !isFiniteNumber(actualWeight)) {
            return NextResponse.json({ error: 'Invalid actualWeight' }, { status: 400 });
        }
        if (weightProvided && actualWeight <= 0) {
            return NextResponse.json({ error: 'Invalid actualWeight' }, { status: 400 });
        }
    }

    const finalPrice =
        saleType === 'per_weight'
            ? (actualWeight as number) * unitPrice
            : item.ordered_qty * unitPrice;

    const updated = await prisma.$transaction(async (tx) => {
        const updatedItem = await tx.orderItem.update({
            where: { id: itemId },
            data: {
                actual_weight: weightProvided ? (actualWeight as number) : null,
                final_price: finalPrice,
                note: typeof note === 'string' && note.trim() !== '' ? note : null,
                adjusted_by_id: Number(session.user.id),
                adjustment_reason: typeof adjustmentReason === 'string' && adjustmentReason.trim() !== '' ? adjustmentReason : null,
            },
            include: { product: true },
        });

        // Recalculate and sync final_total on the parent Order
        const allItems = await tx.orderItem.findMany({
            where: { order_id: updatedItem.order_id },
            select: { final_price: true, ordered_qty: true, unit_price: true },
        });
        const newFinalTotal = Math.round(
            allItems.reduce((sum, i) => sum + (i.final_price ?? i.ordered_qty * i.unit_price), 0) * 100
        ) / 100;
        await tx.order.update({
            where: { id: updatedItem.order_id },
            data: { final_total: newFinalTotal },
        });

        return updatedItem;
    });

    return NextResponse.json(updated);
}
