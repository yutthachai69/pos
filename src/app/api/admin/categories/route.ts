import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const prisma = new PrismaClient();

// GET all categories
export async function GET() {
    const categories = await prisma.category.findMany({
        orderBy: { sort_order: 'asc' },
        include: { _count: { select: { products: true } } },
    });
    return NextResponse.json(categories);
}

// POST create category
export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const category = await prisma.category.create({
        data: { name: body.name, slug: body.slug, emoji: body.emoji || null, sort_order: body.sort_order || 0 },
    });
    return NextResponse.json(category, { status: 201 });
}

// PUT update category
export async function PUT(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const category = await prisma.category.update({
        where: { id: body.id },
        data: { name: body.name, slug: body.slug, emoji: body.emoji, sort_order: body.sort_order },
    });
    return NextResponse.json(category);
}

// DELETE category
export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();

    // Check if category has products
    const productCount = await prisma.product.count({ where: { category: { id: body.id } } });
    if (productCount > 0) {
        return NextResponse.json({ error: `ลบไม่ได้ มีสินค้าอยู่ ${productCount} รายการ` }, { status: 400 });
    }

    await prisma.category.delete({ where: { id: body.id } });
    return NextResponse.json({ success: true });
}
