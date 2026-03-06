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
    created_at: string;
    user: { name: string; username: string };
    items: { id: number }[];
    delivery_slot: { name: string } | null;
}

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('ALL');

    useEffect(() => {
        fetch('/api/admin/orders')
            .then(res => res.json())
            .then(data => { setOrders(data); setLoading(false); });
    }, []);

    const filtered = filter === 'ALL' ? orders : orders.filter(o => o.status === filter);
    const count = (s: string) => s === 'ALL' ? orders.length : orders.filter(o => o.status === s).length;

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900 font-prompt">📦 จัดการออเดอร์</h1>

            {/* Filter */}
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
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr className="text-xs uppercase text-gray-500 tracking-wider">
                                    <th className="p-4">เลข Order</th>
                                    <th className="p-4">ลูกค้า</th>
                                    <th className="p-4 text-center">รายการ</th>
                                    <th className="p-4">สถานะ</th>
                                    <th className="p-4 text-right">ยอด</th>
                                    <th className="p-4">วันที่</th>
                                    <th className="p-4 text-center">จัดการ</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filtered.map(order => {
                                    const sc = getStatusConfig(order.status);
                                    return (
                                        <tr key={order.id} className="hover:bg-gray-50">
                                            <td className="p-4 font-bold text-gray-900 font-mono">{order.order_number}</td>
                                            <td className="p-4 text-sm text-gray-700">{order.user.name}</td>
                                            <td className="p-4 text-center text-sm text-gray-500">{order.items.length}</td>
                                            <td className="p-4">
                                                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${sc.color} ${sc.textColor}`}>
                                                    {sc.emoji} {sc.label}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right font-bold text-gray-900">฿{(order.final_total ?? order.estimated_total).toFixed(0)}</td>
                                            <td className="p-4 text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}</td>
                                            <td className="p-4 text-center">
                                                <div className="flex justify-center items-center gap-3">
                                                    <Link href={`/admin/orders/${order.id}/print`} target="_blank" className="text-gray-500 hover:text-gray-900 transition-colors" title="พิมพ์บิล">
                                                        🖨️
                                                    </Link>
                                                    <Link href={`/ops/order/${order.id}`} className="text-blue-600 text-sm font-medium hover:underline">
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
