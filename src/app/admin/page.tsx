'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDaysIcon, PrinterIcon, ExclamationTriangleIcon, ClockIcon, ArrowLeftIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';
import { useSession, signOut } from 'next-auth/react';
import { getStatusConfig, type OrderStatusKey } from '@/lib/orderStatus';

interface OrderItem {
    product: { name: string; sku: string };
    ordered_qty: number;
    unit_price: number;
}

interface Order {
    id: number;
    order_number: string;
    status: string;
    estimated_total: number;
    items: OrderItem[];
    delivery_slot: { name: string; start_time: string; end_time: string } | null;
}

interface AggregatedItem {
    name: string;
    totalWeight: number;
    ordersCount: number;
    unit: string;
}

export default function AdminDashboard() {
    const { data: session } = useSession();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/admin/orders')
            .then(res => res.json())
            .then(data => { setOrders(data); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    // Aggregate items from orders with status PENDING or PREPARING
    const activeOrders = orders.filter(o => ['PENDING', 'PREPARING'].includes(o.status));
    const aggregatedItems: AggregatedItem[] = [];
    activeOrders.forEach(order => {
        order.items.forEach(item => {
            const existing = aggregatedItems.find(a => a.name === item.product.name);
            if (existing) {
                existing.totalWeight += item.ordered_qty * 0.5; // ~0.5kg per pack estimate
                existing.ordersCount += 1;
            } else {
                aggregatedItems.push({
                    name: item.product.name,
                    totalWeight: item.ordered_qty * 0.5,
                    ordersCount: 1,
                    unit: 'กก.',
                });
            }
        });
    });

    const statusCounts = {
        pending: orders.filter(o => o.status === 'PENDING').length,
        preparing: orders.filter(o => o.status === 'PREPARING').length,
        delivering: orders.filter(o => o.status === 'DELIVERING').length,
        completed: orders.filter(o => o.status === 'COMPLETED').length,
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8 bg-gray-50 min-h-screen p-6">

            {/* Top Bar */}
            <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <Link href="/" className="flex items-center gap-2 text-gray-500 hover:text-primary-600 transition-colors text-sm font-medium">
                    <ArrowLeftIcon className="w-4 h-4" /> กลับหน้าร้าน
                </Link>
                <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                        <p className="text-sm font-medium text-gray-900">{session?.user?.name}</p>
                        <p className="text-xs text-purple-600 font-bold">ADMIN</p>
                    </div>
                    <div className="w-9 h-9 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold uppercase">
                        {session?.user?.email?.charAt(0) || 'A'}
                    </div>
                    <button onClick={() => signOut({ callbackUrl: '/login' })} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors font-medium">
                        <ArrowRightOnRectangleIcon className="w-5 h-5" />
                        <span className="hidden sm:inline">ออกจากระบบ</span>
                    </button>
                </div>
            </div>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 font-prompt">Admin Dashboard</h1>
                    <p className="text-gray-500 mt-1">ภาพรวมร้าน • {orders.length} ออเดอร์ทั้งหมด</p>
                </div>
                <div className="flex items-center gap-3 bg-white p-2 rounded-lg border border-gray-200 shadow-sm">
                    <CalendarDaysIcon className="w-5 h-5 text-gray-400 ml-2" />
                    <span className="font-bold text-gray-700">{new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-yellow-700">{statusCounts.pending}</p>
                    <p className="text-sm text-yellow-600 font-medium mt-1">🕒 รอยืนยัน</p>
                </div>
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-orange-700">{statusCounts.preparing}</p>
                    <p className="text-sm text-orange-600 font-medium mt-1">🔪 กำลังจัด</p>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-purple-700">{statusCounts.delivering}</p>
                    <p className="text-sm text-purple-600 font-medium mt-1">🚚 กำลังส่ง</p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-green-700">{statusCounts.completed}</p>
                    <p className="text-sm text-green-600 font-medium mt-1">✅ สำเร็จ</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Left: Aggregated Picking List */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gray-50">
                            <div>
                                <h2 className="text-xl font-bold font-prompt text-gray-900">📋 ใบเบิกสินค้ารวม (Picking List)</h2>
                                <p className="text-sm text-gray-500">รวมจากออเดอร์ที่รอจัด {activeOrders.length} ออเดอร์</p>
                            </div>
                            <button className="bg-primary-600 text-white hover:bg-primary-700 font-bold px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-colors">
                                <PrinterIcon className="w-5 h-5" /> พิมพ์ใบเบิก
                            </button>
                        </div>

                        <div className="p-6">
                            {loading ? (
                                <div className="text-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div></div>
                            ) : aggregatedItems.length === 0 ? (
                                <div className="text-center py-8 text-gray-400">ไม่มีสินค้าที่ต้องเบิก</div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-gray-50 text-gray-600 text-sm uppercase tracking-wider">
                                                <th className="p-3 font-bold border-b border-gray-200">สินค้า</th>
                                                <th className="p-3 font-bold border-b border-gray-200 text-center">จำนวนออเดอร์</th>
                                                <th className="p-3 font-bold border-b border-gray-200 text-right">ยอดรวมประเมิน</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {aggregatedItems.map((item, idx) => (
                                                <tr key={idx} className="hover:bg-gray-50">
                                                    <td className="p-3 font-medium text-gray-900">{item.name}</td>
                                                    <td className="p-3 text-center text-gray-500">{item.ordersCount}</td>
                                                    <td className="p-3 text-right">
                                                        <span className="inline-block bg-blue-50 text-blue-800 font-bold px-3 py-1 rounded border border-blue-200">
                                                            ~{item.totalWeight.toFixed(1)} {item.unit}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            <p className="text-xs text-gray-400 mt-4 text-center">
                                * ไปชั่งน้ำหนักจริงได้ที่ <Link href="/ops" className="text-blue-500 underline">หน้า Fulfillment (OPS)</Link>
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right: Recent Orders */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                        <h3 className="font-bold text-gray-900 font-prompt border-b pb-2 mb-4">📦 ออเดอร์ล่าสุด</h3>
                        <div className="space-y-3">
                            {orders.slice(0, 5).map(order => {
                                const sc = getStatusConfig(order.status);
                                return (
                                    <div key={order.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                                        <div>
                                            <p className="font-bold text-gray-900 text-sm">{order.order_number}</p>
                                            <p className="text-xs text-gray-500">{order.items.length} รายการ</p>
                                        </div>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${sc.color} ${sc.textColor}`}>
                                            {sc.emoji} {sc.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                        <Link href="/ops" className="block mt-4 text-center text-blue-600 text-sm font-medium hover:underline">
                            ดูทั้งหมด → OPS Dashboard
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
