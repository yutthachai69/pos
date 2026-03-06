import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
    const slots = await prisma.deliverySlot.findMany({
        where: { is_active: true },
        orderBy: { id: 'asc' },
    });

    return NextResponse.json(slots);
}
