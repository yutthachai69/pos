'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MagnifyingGlassIcon, ArrowLeftIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';
import { useSession, signOut } from 'next-auth/react';
import { getStatusConfig, ORDER_STATUSES, type OrderStatusKey } from '@/lib/orderStatus';

interface OrderItem {
    id: number;
    product: { name: string; image: string | null };
    ordered_qty: number;
    unit_price: number;
    actual_weight: number | null;
    final_price: number | null;
}

interface Order {
    id: number;
    order_number: string;
    status: string;
    estimated_total: number;
    final_total: number | null;
    created_at: string;
    user: { name: string; username: string };
    items: OrderItem[];
    delivery_slot: { name: string; start_time: string; end_time: string } | null;
}

const OPS_STATUSES: OrderStatusKey[] = ['PENDING', 'PREPARING', 'ADJUSTMENT'];
const DRIVER_STATUSES: OrderStatusKey[] = ['ADJUSTMENT', 'DELIVERING', 'COMPLETED'];

export default function OpsDashboard() {
    const { data: session } = useSession();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<string>('ALL');
    const [search, setSearch] = useState('');
    const [driverModal, setDriverModal] = useState<{ orderId: number; nextStatus: string } | null>(null);
    const [driverPhone, setDriverPhone] = useState('');

    const fetchOrders = () => {
        fetch('/api/admin/orders')
            .then(res => res.json())
            .then(data => { setOrders(data); setLoading(false); })
            .catch(() => setLoading(false));
    };

    useEffect(() => { fetchOrders(); }, []);

    const userRole = session?.user?.role;
    const allowedStatuses = userRole === 'DRIVER' ? DRIVER_STATUSES : OPS_STATUSES;

    const filteredOrders = orders
        .filter(o => filterStatus === 'ALL' ? allowedStatuses.includes(o.status as OrderStatusKey) : o.status === filterStatus)
        .filter(o => search === '' || o.order_number.toLowerCase().includes(search.toLowerCase()) || o.user.name.toLowerCase().includes(search.toLowerCase()));

    const statusCounts = (key: string) => key === 'ALL'
        ? orders.filter(o => allowedStatuses.includes(o.status as OrderStatusKey)).length
        : orders.filter(o => o.status === key).length;

    const handleStatusUpdate = async (orderId: number, newStatus: string) => {
        // If advancing to DELIVERING, show modal for driver phone
        if (newStatus === 'DELIVERING') {
            setDriverModal({ orderId, nextStatus: newStatus });
            setDriverPhone('');
            return;
        }
        await fetch('/api/admin/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId, status: newStatus }),
        });
        fetchOrders();
    };

    const confirmDriverModal = async () => {
        if (!driverModal) return;
        await fetch('/api/admin/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: driverModal.orderId, status: driverModal.nextStatus, driverPhone: driverPhone || null }),
        });
        setDriverModal(null);
        setDriverPhone('');
        fetchOrders();
    };

    const getNextAction = (
        current: string
    ): { label: string; next: OrderStatusKey; style: string; disabled?: boolean } | null => {
        switch (current) {
            case 'PENDING':
                return userRole === 'DRIVER'
                    ? null
                    : { label: '🔪 รับงาน (เริ่มชั่ง)', next: 'PREPARING', style: 'bg-orange-50 border-orange-300 text-orange-700 hover:bg-orange-100' };
            case 'PREPARING': {
                if (userRole === 'DRIVER') return null;
                // Prevent advancing if not all items are weighed yet.
                return { label: '💰 สรุปยอด', next: 'ADJUSTMENT', style: 'bg-blue-50 border-blue-300 text-blue-700 hover:bg-blue-100', disabled: false };
            }
            case 'ADJUSTMENT':
                return { label: '🚚 ส่งของ', next: 'DELIVERING', style: 'bg-purple-50 border-purple-300 text-purple-700 hover:bg-purple-100' };
            case 'DELIVERING':
                return { label: '✅ ส่งสำเร็จ', next: 'COMPLETED', style: 'bg-green-50 border-green-300 text-green-700 hover:bg-green-100' };
            default:
                return null;
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6">
            {/* Top Bar */}
            <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <Link href="/" className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors text-sm font-medium">
                    <ArrowLeftIcon className="w-4 h-4" /> กลับหน้าร้าน
                </Link>
                <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                        <p className="text-sm font-medium text-gray-900">{session?.user?.name}</p>
                        <p className="text-xs text-blue-600 font-bold">{userRole || 'OPS'}</p>
                    </div>
                    <div className="w-9 h-9 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold uppercase">
                        {session?.user?.email?.charAt(0) || 'O'}
                    </div>
                    <button onClick={() => signOut({ callbackUrl: '/login' })} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600">
                        <ArrowRightOnRectangleIcon className="w-5 h-5" />
                        <span className="hidden sm:inline">ออกจากระบบ</span>
                    </button>
                </div>
            </div>

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-blue-200 pb-4">
                <div>
                    <h2 className="text-2xl font-bold text-blue-900 font-prompt">📋 รายการออเดอร์ทั้งหมด</h2>
                    <p className="text-blue-700 text-sm">{orders.length} ออเดอร์ • อัปเดตล่าสุด {new Date().toLocaleTimeString('th-TH')}</p>
                </div>
                <div className="relative w-full md:w-72">
                    <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="ค้นหา Order ID / ชื่อลูกค้า..." className="w-full pl-10 pr-4 py-2 rounded-lg border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <button onClick={() => setFilterStatus('ALL')} className={`flex-shrink-0 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${filterStatus === 'ALL' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
                    ทั้งหมด ({statusCounts('ALL')})
                </button>
                {allowedStatuses.map(key => {
                    const config = ORDER_STATUSES[key];
                    return (
                        <button key={key} onClick={() => setFilterStatus(key)} className={`flex-shrink-0 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${filterStatus === key ? `${config.color} ${config.textColor} ring-2 ring-current` : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
                            {config.emoji} {config.label} ({statusCounts(key)})
                        </button>
                    );
                })}
            </div>

            {/* Order List */}
            {loading ? (
                <div className="text-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div></div>
            ) : filteredOrders.length === 0 ? (
                <div className="text-center py-16 text-gray-400"><p className="text-lg font-medium">ไม่มีออเดอร์</p></div>
            ) : (
                <div className="space-y-3">
                    {filteredOrders.map(order => {
                        const statusConfig = getStatusConfig(order.status);
                        const nextAction = getNextAction(order.status);
                        const weighedItems = order.items.filter(i => i.actual_weight !== null).length;
                        const totalItemsCount = order.items.length;
                        const canAdvanceFromPreparing = order.status !== 'PREPARING' || weighedItems === totalItemsCount;

                        return (
                            <div key={order.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                <div className="p-4 sm:p-5">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <span className="font-bold text-gray-900 font-prompt text-lg">{order.order_number}</span>
                                            <p className="text-sm text-gray-500 mt-0.5">{order.user.name}</p>
                                            {order.delivery_slot && (
                                                <p className="text-xs text-gray-400 mt-1">🕐 {order.delivery_slot.name} ({order.delivery_slot.start_time}-{order.delivery_slot.end_time})</p>
                                            )}
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${statusConfig.color} ${statusConfig.textColor}`}>
                                                {statusConfig.emoji} {statusConfig.label}
                                            </span>
                                            <p className="font-bold text-gray-900 mt-2">~฿{order.estimated_total.toFixed(0)}</p>
                                        </div>
                                    </div>

                                    {/* Progress for weighing */}
                                    {order.status === 'PREPARING' && (
                                        <div className="mt-3 bg-orange-50 rounded-lg p-3">
                                            <div className="flex justify-between text-xs font-medium text-orange-700 mb-1">
                                                <span>ชั่งน้ำหนัก</span>
                                                <span>{weighedItems}/{totalItemsCount} รายการ</span>
                                            </div>
                                            <div className="w-full bg-orange-200 rounded-full h-2">
                                                <div className="bg-orange-500 h-2 rounded-full transition-all" style={{ width: `${(weighedItems / totalItemsCount) * 100}%` }}></div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Items summary */}
                                    <div className="mt-3 text-xs text-gray-500">
                                        {order.items.map(item => (
                                            <span key={item.id} className="inline-flex items-center bg-gray-100 rounded px-2 py-0.5 mr-1 mb-1">
                                                {item.product.image} {item.product.name.slice(0, 15)}{item.product.name.length > 15 ? '...' : ''} ×{item.ordered_qty}
                                            </span>
                                        ))}
                                    </div>

                                    {/* Actions */}
                                    <div className="mt-4 flex items-center gap-2">
                                        {(order.status === 'PENDING' && userRole !== 'DRIVER') && (
                                            <Link href={`/ops/order/${order.id}`} className="flex-1 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-lg text-center hover:bg-blue-700 transition-colors">
                                                📋 ดูรายละเอียด
                                            </Link>
                                        )}
                                        {(order.status === 'PREPARING' && userRole !== 'DRIVER') && (
                                            <Link href={`/ops/order/${order.id}`} className="flex-1 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-lg text-center hover:bg-blue-700 transition-colors">
                                                ⚖️ ชั่งน้ำหนัก
                                            </Link>
                                        )}
                                        {nextAction && (
                                            <button
                                                onClick={() => handleStatusUpdate(order.id, nextAction.next)}
                                                disabled={order.status === 'PREPARING' && !canAdvanceFromPreparing}
                                                className={`flex-1 py-2.5 text-sm font-bold rounded-lg text-center transition-colors border-2 ${nextAction.style} disabled:opacity-50 disabled:cursor-not-allowed`}
                                            >
                                                {nextAction.label}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Refresh button */}
            <button onClick={fetchOrders} className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 flex items-center justify-center text-xl z-50">
                🔄
            </button>

            {/* Driver Phone Modal */}
            {driverModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
                        <div className="bg-purple-50 border-b border-purple-100 p-5">
                            <h3 className="text-lg font-bold text-purple-900 font-prompt flex items-center gap-2">🚚 กรอกข้อมูลจัดส่ง</h3>
                            <p className="text-sm text-purple-600 mt-1">ใส่เบอร์โทรคนขับเพื่อให้ลูกค้าติดต่อได้</p>
                        </div>
                        <div className="p-5 space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">📱 เบอร์โทรคนขับ</label>
                                <input
                                    type="tel"
                                    value={driverPhone}
                                    onChange={e => setDriverPhone(e.target.value)}
                                    placeholder="เช่น 081-234-5678"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-lg text-center font-bold focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    autoFocus
                                />
                                <p className="text-xs text-gray-400 mt-2">* ไม่จำเป็นต้องกรอก กดข้ามได้</p>
                            </div>
                            <div className="flex gap-3">
                                <button onClick={() => setDriverModal(null)} className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors">
                                    ยกเลิก
                                </button>
                                <button onClick={confirmDriverModal} className="flex-1 py-3 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700 transition-colors shadow-lg">
                                    🚚 ยืนยันส่งของ
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
