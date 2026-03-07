import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date') || new Date().toISOString();
    const date = new Date(dateStr);
    
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    try {
        // Use Raw SQL because prisma generate is blocked by file locks on Windows
        const closings = await (prisma as any).$queryRaw`
            SELECT * FROM "DailyClosing" 
            WHERE "closing_date" >= ${start} AND "closing_date" <= ${end}
            LIMIT 1
        `;

        const closing = closings && closings.length > 0 ? closings[0] : null;
        return NextResponse.json(closing || { closed: false });
    } catch (error) {
        console.error('Closing GET error:', error);
        return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions) as any;
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { 
        date, 
        system_cash, 
        actual_cash, 
        difference, 
        total_sales, 
        pos_sales, 
        online_sales, 
        note 
    } = body;

    const closingDate = new Date(date);
    closingDate.setHours(0, 0, 0, 0);

    try {
        // Check if exists first with Raw SQL
        const existing = await (prisma as any).$queryRaw`
            SELECT id FROM "DailyClosing" WHERE "closing_date" = ${closingDate} LIMIT 1
        `;

        let closing;
        if (existing && existing.length > 0) {
            // Update
            const updated = await (prisma as any).$queryRaw`
                UPDATE "DailyClosing"
                SET 
                    "system_cash" = ${system_cash},
                    "actual_cash" = ${actual_cash},
                    "difference" = ${difference},
                    "total_sales" = ${total_sales},
                    "pos_sales" = ${pos_sales},
                    "online_sales" = ${online_sales},
                    "closed_by" = ${Number(session.user.id)},
                    "note" = ${note}
                WHERE "id" = ${existing[0].id}
                RETURNING *
            `;
            closing = updated[0];
        } else {
            // Insert
            const inserted = await (prisma as any).$queryRaw`
                INSERT INTO "DailyClosing" (
                    "closing_date", "system_cash", "actual_cash", "difference", 
                    "total_sales", "pos_sales", "online_sales", "closed_by", "note"
                ) VALUES (
                    ${closingDate}, ${system_cash}, ${actual_cash}, ${difference}, 
                    ${total_sales}, ${pos_sales}, ${online_sales}, ${Number(session.user.id)}, ${note}
                )
                RETURNING *
            `;
            closing = inserted[0];
        }

        return NextResponse.json(closing);
    } catch (error) {
        console.error('Closing POST error:', error);
        return NextResponse.json({ error: 'Failed to close day' }, { status: 500 });
    }
}
