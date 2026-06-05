import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
    try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date') || new Date().toISOString();
    const date = new Date(dateStr);

    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const orders = await prisma.order.findMany({
        where: {
            created_at: {
                gte: start,
                lte: end,
            },
        },
        include: {
            user: { select: { name: true } },
            items: {
                include: {
                    product: { select: { name: true, image: true, sale_type: true } }
                }
            }
        },
        orderBy: { created_at: 'desc' }
    });

    const productSales = new Map<number, { name: string, qty: number, revenue: number, sale_type: string }>();

    const summary = {
        totalSales: 0,
        totalOrders: orders.length,
        posSales: 0,
        posCount: 0,
        onlineSales: 0,
        onlineCount: 0,
        cashTotal: 0,
        transferTotal: 0,
        bestSellers: [] as any[],
        orders: orders.map((o: any) => ({
            id: o.id,
            order_number: o.order_number,
            total: o.final_total ?? o.estimated_total,
            method: o.payment_method,
            customer: o.user.name,
            time: o.created_at,
            isPos: o.order_number.startsWith('POS-')
        }))
    };

    orders.forEach((order: any) => {
        const amount = order.final_total ?? order.estimated_total;
        summary.totalSales += amount;

        if (order.order_number.startsWith('POS-')) {
            summary.posSales += amount;
            summary.posCount++;
        } else {
            summary.onlineSales += amount;
            summary.onlineCount++;
        }

        if (order.payment_method === 'CASH') {
            summary.cashTotal += amount;
        } else if (order.payment_method === 'TRANSFER') {
            summary.transferTotal += amount;
        }

        // Aggregate Product Sales
        order.items.forEach((item: any) => {
            const pId = item.product_id;
            const existing = productSales.get(pId) || { name: item.product.name, qty: 0, revenue: 0, sale_type: item.product.sale_type };
            
            const itemQty = item.actual_weight || item.ordered_qty;
            const itemRevenue = item.final_price || Math.round(item.ordered_qty * item.unit_price * 100) / 100;
            
            existing.qty += itemQty;
            existing.revenue += itemRevenue;
            productSales.set(pId, existing);
        });
    });

    summary.bestSellers = Array.from(productSales.entries())
        .map(([id, data]) => ({ id, ...data }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10); // Top 10

    return NextResponse.json(summary);
    } catch (error) {
        console.error('Daily report error:', error);
        return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการโหลดรายงาน' }, { status: 500 });
    }
}
