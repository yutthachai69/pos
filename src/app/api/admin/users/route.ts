import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

// GET all users
export async function GET() {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const users = await prisma.user.findMany({
        select: { id: true, name: true, username: true, role: true, type: true },
        orderBy: { id: 'asc' },
    });
    return NextResponse.json(users);
}

// POST create new user
export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { name, username, password, role, type } = body;

    if (!name || !username || !password) {
        return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
        return NextResponse.json({ error: 'Username already exists' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
        data: { name, username, password: passwordHash, role: role || 'CUSTOMER', type: type || 'retail', tier: 'standard' },
    });

    return NextResponse.json({ id: user.id, name: user.name, username: user.username, role: user.role }, { status: 201 });
}

// PUT update user
export async function PUT(request: Request) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { id, name, username, password, role, type } = body;

    if (!id) return NextResponse.json({ error: 'Missing user id' }, { status: 400 });

    const updateData: any = {};
    if (name) updateData.name = name;
    if (username) updateData.username = username;
    if (role) updateData.role = role;
    if (type) updateData.type = type;
    if (password && password.length > 0) {
        updateData.password = await bcrypt.hash(password, 10);
    }

    const user = await prisma.user.update({
        where: { id },
        data: updateData,
    });

    return NextResponse.json({ id: user.id, name: user.name, username: user.username, role: user.role });
}
