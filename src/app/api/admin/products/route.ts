import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET all products
export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.role || !['ADMIN', 'OPS'].includes(session.user.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const products = await prisma.product.findMany({
        orderBy: { id: 'asc' },
        include: { category: true, inventory: true },
    });
    return NextResponse.json(products);
}

// POST new product
export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const product = await prisma.product.create({
        data: {
            name: body.name,
            sku: body.sku,
            category: { connect: { id: body.category_id } },
            base_price: body.base_price,
            wholesale_price: body.wholesale_price ?? null,
            sale_type: body.sale_type || 'per_weight',
            is_frozen: body.is_frozen || false,
            image: body.image || null,
            inventory: body.stock ? {
                create: {
                    quantity: Number(body.stock),
                    batch_no: 'INIT',
                    expiry_date: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
                }
            } : undefined,
        } as any,
    });
    return NextResponse.json(product, { status: 201 });
}

// PUT update product
export async function PUT(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const product = await prisma.product.update({
        where: { id: body.id },
        data: {
            name: body.name,
            sku: body.sku,
            category: { connect: { id: body.category_id } },
            base_price: body.base_price,
            wholesale_price: body.wholesale_price ?? null,
            sale_type: body.sale_type,
            is_frozen: body.is_frozen,
            image: body.image,
            inventory: body.stock ? {
                create: {
                    quantity: Number(body.stock),
                    batch_no: 'UPDATE_' + Date.now(),
                    expiry_date: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
                }
            } : undefined,
        } as any,
    });
    return NextResponse.json(product);
}

// DELETE product
export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    await prisma.product.delete({ where: { id: body.id } });
    return NextResponse.json({ success: true });
}
