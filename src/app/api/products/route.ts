import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Public endpoint — no auth required, returns only active products for storefront
export async function GET() {
    const products = await prisma.product.findMany({
        orderBy: { id: 'asc' },
        include: {
            category: true,
            inventory: { select: { quantity: true } },
        },
    });
    return NextResponse.json(products);
}
