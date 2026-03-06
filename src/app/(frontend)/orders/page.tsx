'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';
import { getStatusConfig, ORDER_STATUSES, type OrderStatusKey } from '@/lib/orderStatus';

interface OrderSummary {
    id: number;
    order_number: string;
    status: string;
    estimated_total: number;
    final_total: number | null;
    delivery_fee: number;
    created_at: string;
    items: { id: number }[];
    delivery_slot: { name: string; start_time: string; end_time: string } | null;
}

export default function OrderHistoryPage() {
    const { status: authStatus } = useSession();
    const [orders, setOrders] = useState<OrderSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<string>('ALL');

    useEffect(() => {
        if (authStatus === 'authenticated') {
            fetch('/api/orders')
                .then(res => res.json())
                .then(data => {
                    setOrders(data);
                    setLoading(false);
                })
                .catch(() => setLoading(false));
        }
    }, [authStatus]);

    const filteredOrders = filterStatus === 'ALL'
        ? orders
        : orders.filter(o => o.status === filterStatus);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <ClipboardDocumentListIcon className="w-7 h-7 text-primary-600" />
                <h1 className="text-2xl font-bold text-gray-900 font-prompt">ประวัติการสั่งซื้อ</h1>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <button
                    onClick={() => setFilterStatus('ALL')}
                    className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${filterStatus === 'ALL'
                            ? 'bg-gray-900 text-white'
                            : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                        }`}
                >
                    ทั้งหมด ({orders.length})
                </button>
                {(Object.keys(ORDER_STATUSES) as OrderStatusKey[]).map(key => {
                    const config = ORDER_STATUSES[key];
                    const count = orders.filter(o => o.status === key).length;
                    return (
                        <button
                            key={key}
                            onClick={() => setFilterStatus(key)}
                            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${filterStatus === key
                                    ? `${config.color} ${config.textColor} ring-2 ring-offset-1 ring-current`
                                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                                }`}
                        >
                            {config.emoji} {config.label} ({count})
                        </button>
                    );
                })}
            </div>

            {/* Order List */}
            {filteredOrders.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                    <ClipboardDocumentListIcon className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg font-medium">ยังไม่มีคำสั่งซื้อ</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredOrders.map(order => {
                        const statusConfig = getStatusConfig(order.status);
                        const displayItemsTotal = order.final_total ?? order.estimated_total;
                        const displayTotalWithDelivery = displayItemsTotal + (order.delivery_fee ?? 0);
                        const estimatedWithDelivery = order.estimated_total + (order.delivery_fee ?? 0);
                        return (
                            <Link
                                key={order.id}
                                href={`/orders/${order.id}`}
                                className="block bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:border-gray-200 transition-all p-5"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <span className="font-bold text-gray-900 font-prompt text-lg">{order.order_number}</span>
                                        <p className="text-sm text-gray-500 mt-0.5">
                                            {new Date(order.created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}
                                            {' • '}
                                            {order.items.length} รายการ
                                        </p>
                                    </div>
                                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${statusConfig.color} ${statusConfig.textColor}`}>
                                        {statusConfig.emoji} {statusConfig.label}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="text-sm text-gray-500">
                                        {order.delivery_slot && (
                                            <span>🕐 {order.delivery_slot.name} ({order.delivery_slot.start_time} - {order.delivery_slot.end_time})</span>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        {order.final_total && order.final_total !== order.estimated_total && (
                                            <span className="text-xs text-gray-400 line-through mr-2">฿{estimatedWithDelivery.toFixed(0)}</span>
                                        )}
                                        <span className="font-bold text-gray-900 text-lg">฿{displayTotalWithDelivery.toFixed(0)}</span>
                                        <p className="text-[11px] text-gray-400">รวมค่าส่งแล้ว</p>
                                    </div>
                                </div>

                                <div className="mt-3 flex justify-end">
                                    <span className="text-primary-600 text-sm font-medium">ดูรายละเอียด &rarr;</span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
