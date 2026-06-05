'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getStatusConfig, ORDER_STATUSES, type OrderStatusKey } from '@/lib/orderStatus';

interface Order {
    id: number;
    order_number: string;
    status: string;
    estimated_total: number;
    final_total: number | null;
    payment_method: string | null;
    payment_received: number | null;
    created_at: string;
    user: { name: string; username: string };
    items: { id: number }[];
    delivery_slot: { name: string } | null;
}

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('ALL');
    const [sourceFilter, setSourceFilter] = useState<'ALL' | 'ONLINE' | 'POS'>('ALL');
    const [confirmingId, setConfirmingId] = useState<number | null>(null);

    const confirmTransfer = async (orderId: number, amount: number) => {
        setConfirmingId(orderId);
        try {
            const res = await fetch('/api/admin/orders', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId, confirmPayment: true, paymentReceived: amount }),
            });
            if (res.ok) {
                const updated = await res.json();
                setOrders(prev => prev.map(o => o.id === orderId ? { ...o, payment_received: updated.payment_received } : o));
            }
        } finally {
            setConfirmingId(null);
        }
    };

    useEffect(() => {
        fetch('/api/admin/orders')
            .then(res => res.json())
            .then(data => { setOrders(data); setLoading(false); });
    }, []);

    const filtered = orders.filter(o => {
        const matchesStatus = filter === 'ALL' ? true : o.status === filter;
        const isPos = o.order_number.startsWith('POS-');
        const isOnline = o.order_number.startsWith('FF-');
        
        let matchesSource = true;
        if (sourceFilter === 'ONLINE') matchesSource = isOnline;
        if (sourceFilter === 'POS') matchesSource = isPos;
        
        return matchesStatus && matchesSource;
    });

    const count = (s: string) => s === 'ALL' ? orders.length : orders.filter(o => o.status === s).length;
    const sourceCount = (src: 'ONLINE' | 'POS') => orders.filter(o => {
        if (src === 'ONLINE') return o.order_number.startsWith('FF-');
        if (src === 'POS') return o.order_number.startsWith('POS-');
        return false;
    }).length;

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h1 className="text-2xl font-bold text-gray-900 font-prompt">📦 จัดการออเดอร์</h1>
                <Link href="/admin/reports/daily" className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-xl font-bold text-sm hover:bg-primary-100 transition-all">
                    📊 สรุปยอดขายประจำวัน
                </Link>
            </div>

            {/* Source Tabs */}
            <div className="flex border-b border-gray-200">
                <button 
                    onClick={() => setSourceFilter('ALL')}
                    className={`px-6 py-3 text-sm font-bold border-b-2 transition-all ${sourceFilter === 'ALL' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                >
                    ทั้งหมด ({orders.length})
                </button>
                <button 
                    onClick={() => setSourceFilter('ONLINE')}
                    className={`px-6 py-3 text-sm font-bold border-b-2 transition-all ${sourceFilter === 'ONLINE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                >
                    🌐 สั่งออนไลน์ ({sourceCount('ONLINE')})
                </button>
                <button 
                    onClick={() => setSourceFilter('POS')}
                    className={`px-6 py-3 text-sm font-bold border-b-2 transition-all ${sourceFilter === 'POS' ? 'border-green-600 text-green-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                >
                    🛒 หน้าร้าน (POS) ({sourceCount('POS')})
                </button>
            </div>

            {/* Status Filter */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <button onClick={() => setFilter('ALL')} className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium ${filter === 'ALL' ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
                    ทั้งหมด ({count('ALL')})
                </button>
                {(Object.keys(ORDER_STATUSES) as OrderStatusKey[]).map(key => {
                    const c = ORDER_STATUSES[key];
                    return (
                        <button key={key} onClick={() => setFilter(key)} className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium ${filter === key ? `${c.color} ${c.textColor} ring-2 ring-current` : 'bg-white text-gray-600 border border-gray-200'}`}>
                            {c.emoji} {c.label} ({count(key)})
                        </button>
                    );
                })}
            </div>

            {loading ? (
                <div className="text-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto"></div></div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-16 text-gray-400 text-lg">ไม่มีออเดอร์</div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left font-prompt">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr className="text-xs uppercase text-gray-500 tracking-wider">
                                    <th className="p-4">รายการ</th>
                                    <th className="p-4">แหล่งที่มา</th>
                                    <th className="p-4">ลูกค้า</th>
                                    <th className="p-4">สถานะ</th>
                                    <th className="p-4 text-right">ยอด</th>
                                    <th className="p-4">วันที่</th>
                                    <th className="p-4 text-center">จัดการ</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filtered.map(order => {
                                    const sc = getStatusConfig(order.status);
                                    const isPos = order.order_number.startsWith('POS-');
                                    return (
                                        <tr key={order.id} className="hover:bg-gray-50">
                                            <td className="p-4">
                                                <div className="font-bold text-gray-900 font-mono text-sm">{order.order_number}</div>
                                                <div className="text-[10px] text-gray-400">{order.items.length} รายการ</div>
                                            </td>
                                            <td className="p-4">
                                                {isPos ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-green-50 text-green-600 text-[10px] font-black uppercase ring-1 ring-green-100">
                                                        🛒 POS
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-50 text-blue-600 text-[10px] font-black uppercase ring-1 ring-blue-100">
                                                        🌐 ONLINE
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-4 text-sm text-gray-700">{order.user.name}</td>
                                            <td className="p-4">
                                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${sc.color} ${sc.textColor}`}>
                                                    {sc.emoji} {sc.label}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="font-bold text-gray-900 text-sm">฿{(order.final_total ?? order.estimated_total).toLocaleString()}</div>
                                                {order.payment_method === 'TRANSFER' && order.payment_received == null && (
                                                    <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 border border-yellow-200">
                                                        💸 รอยืนยันโอน
                                                    </span>
                                                )}
                                                {order.payment_method === 'TRANSFER' && order.payment_received != null && (
                                                    <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200">
                                                        ✅ รับโอนแล้ว
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-4 text-[11px] text-gray-500">{new Date(order.created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}</td>
                                            <td className="p-4 text-center">
                                                <div className="flex justify-center items-center gap-2">
                                                    {order.payment_method === 'TRANSFER' && order.payment_received == null && (
                                                        <button
                                                            onClick={() => confirmTransfer(order.id, order.final_total ?? order.estimated_total)}
                                                            disabled={confirmingId === order.id}
                                                            className="text-[11px] font-bold px-3 py-1.5 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors disabled:opacity-50"
                                                        >
                                                            {confirmingId === order.id ? '...' : 'ยืนยันรับโอน'}
                                                        </button>
                                                    )}
                                                    <Link href={`/admin/orders/${order.id}/print`} target="_blank" className="p-2 hover:bg-gray-100 rounded-lg transition-colors" title="พิมพ์บิล">
                                                        🖨️
                                                    </Link>
                                                    <Link href={`/ops/order/${order.id}`} className="text-primary-600 text-sm font-bold hover:underline">
                                                        ดู →
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
