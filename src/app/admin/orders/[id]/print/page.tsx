import { PrismaClient } from '@prisma/client';
import { notFound } from 'next/navigation';
import PrintReceiptClient from './PrintReceiptClient';

const prisma = new PrismaClient();

export default async function PrintReceiptPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const order = await prisma.order.findUnique({
        where: { id: Number(id) },
        include: {
            user: true,
            items: {
                include: { product: true }
            },
            delivery_slot: true
        }
    });

    if (!order) {
        notFound();
    }

    // Convert decimal/datetime correctly for client
    const safeOrder = {
        ...order,
        created_at: order.created_at.toISOString(),
        items: order.items.map(item => ({
            ...item,
            product: { ...item.product }
        }))
    };

    return <PrintReceiptClient order={safeOrder as any} />;
}
