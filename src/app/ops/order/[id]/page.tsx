'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { getStatusConfig } from '@/lib/orderStatus';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useSession } from 'next-auth/react';
import {
    TruckIcon,
    CurrencyDollarIcon,
    ArrowLeftIcon,
    CheckCircleIcon
} from '@heroicons/react/24/outline';

interface OrderItem {
    id: number;
    ordered_qty: number;
    unit_price: number;
    actual_weight: number | null;
    final_price: number | null;
    note: string | null;
    product: { name: string; image: string | null; sale_type: string };
}

interface OrderDetail {
    id: number;
    order_number: string;
    status: string;
    estimated_total: number;
    final_total: number | null;
    user: { name: string };
    items: OrderItem[];
    delivery_slot: { name: string; start_time: string; end_time: string } | null;
}

export default function OpsOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [order, setOrder] = useState<OrderDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [weightInputs, setWeightInputs] = useState<Record<number, string>>({});
    const [noteInputs, setNoteInputs] = useState<Record<number, string>>({});
    const [savingItemId, setSavingItemId] = useState<number | null>(null);
    const [driverModal, setDriverModal] = useState(false);
    const [driverPhone, setDriverPhone] = useState('');
    const [alertDialog, setAlertDialog] = useState<{ open: boolean; title: string; message: string; variant: 'danger' | 'warning' | 'info' }>({ open: false, title: '', message: '', variant: 'warning' });
    const { data: session } = useSession();
    const isDriver = session?.user?.role === 'DRIVER';

    const fetchOrder = () => {
        fetch(`/api/admin/orders`)
            .then(res => res.json())
            .then((data: OrderDetail[]) => {
                const found = data.find(o => o.id === parseInt(id));
                if (found) {
                    setOrder(found);
                    // Initialize weight and note inputs
                    const wInputs: Record<number, string> = {};
                    const nInputs: Record<number, string> = {};
                    found.items.forEach(item => {
                        wInputs[item.id] = item.actual_weight !== null
                            ? String(item.actual_weight)
                            : (item.product.sale_type === 'per_pack' ? String(item.ordered_qty) : '');
                        nInputs[item.id] = item.note || '';
                    });
                    setWeightInputs(wInputs);
                    setNoteInputs(nInputs);
                }
                setLoading(false);
            });
    };

    useEffect(() => { fetchOrder(); }, [id]);

    const handleWeighItem = async (itemId: number) => {
        const weight = parseFloat(weightInputs[itemId]);
        const note = noteInputs[itemId] || '';

        if (isNaN(weight) || weight < 0) {
            setAlertDialog({ open: true, title: 'ค่าไม่ถูกต้อง', message: 'กรุณาใส่จำนวนที่ถูกต้อง (0 หรือมากกว่าสำหรับสินค้าหมด)', variant: 'warning' });
            return;
        }

        setSavingItemId(itemId);
        try {
            await fetch('/api/admin/items', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ itemId, actualWeight: weight, note }),
            });
            fetchOrder();
        } catch {
            setAlertDialog({ open: true, title: 'ผิดพลาด', message: 'เกิดข้อผิดพลาดในการบันทึก กรุณาลองใหม่', variant: 'danger' });
        } finally {
            setSavingItemId(null);
        }
    };

    const handleStatusUpdate = async (newStatus: string) => {
        if (!order) return;
        if (newStatus === 'DELIVERING') {
            setDriverModal(true);
            setDriverPhone('');
            return;
        }
        await fetch('/api/admin/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: order.id, status: newStatus }),
        });
        fetchOrder();
    };

    const confirmDriverModal = async () => {
        if (!order) return;
        await fetch('/api/admin/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: order.id, status: 'DELIVERING', driverPhone: driverPhone || null }),
        });
        setDriverModal(false);
        setDriverPhone('');
        fetchOrder();
    };

    if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div></div>;
    if (!order) return <div className="text-center py-16 text-gray-500">ไม่พบออเดอร์</div>;

    const statusConfig = getStatusConfig(order.status);
    const weighedCount = order.items.filter(i => i.actual_weight !== null).length;
    const allWeighed = weighedCount === order.items.length;

    return (
        <div className="max-w-3xl mx-auto space-y-6 p-4 sm:p-6 pb-24">
            {/* Back */}
            <Link href="/ops" className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 text-sm font-medium">
                <ArrowLeftIcon className="w-4 h-4" /> กลับหน้ารายการ
            </Link>

            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-start justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 font-prompt">{order.order_number}</h1>
                        <p className="text-gray-500 mt-1">ลูกค้า: <span className="font-medium text-gray-700">{order.user.name}</span></p>
                        {order.delivery_slot && (
                            <p className="text-sm text-gray-400 mt-1">🕐 {order.delivery_slot.name} ({order.delivery_slot.start_time}-{order.delivery_slot.end_time})</p>
                        )}
                        <span className="text-gray-500 font-medium">| {order.items.length} รายการ</span>
                    </div>

                    <div className="flex gap-2">
                        <Link
                            href={`/admin/orders/${order.id}/print`}
                            target="_blank"
                            className="bg-white text-gray-700 border border-gray-300 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-gray-50 transition-colors"
                        >
                            🖨️ พิมพ์บิล
                        </Link>
                        {statusConfig && (
                            <span className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 ${statusConfig.color} ${statusConfig.textColor}`}>
                                {statusConfig.emoji} {statusConfig.label}
                            </span>
                        )}
                    </div>
                </div>
                {/* Weighing Progress */}
                <div className="mt-4 bg-gray-50 rounded-xl p-4">
                    <div className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                        <span>⚖️ ชั่งน้ำหนัก</span>
                        <span className={allWeighed ? 'text-green-600' : 'text-orange-600'}>{weighedCount}/{order.items.length} รายการ</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                        <div className={`h-3 rounded-full transition-all duration-500 ${allWeighed ? 'bg-green-500' : 'bg-orange-500'}`} style={{ width: `${(weighedCount / order.items.length) * 100}%` }}></div>
                    </div>
                </div>
            </div>

            {/* Items - Weighing Cards */}
            <div className="space-y-4">
                <h2 className="font-bold text-gray-900 font-prompt text-lg">📦 รายการสินค้า</h2>
                {order.items.map(item => {
                    const isWeighed = item.actual_weight !== null;
                    return (
                        <div key={item.id} className={`bg-white rounded-2xl shadow-sm border-2 overflow-hidden ${isWeighed ? 'border-green-200' : 'border-orange-200'}`}>
                            <div className="p-5">
                                <div className="flex items-start gap-4">
                                    <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center text-3xl flex-shrink-0">
                                        {item.product.image || '📦'}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-gray-900">{item.product.name}</p>
                                        <p className="text-sm text-gray-500 mt-1">
                                            สั่ง: {item.ordered_qty} {item.product.sale_type === 'per_weight' ? 'แพ็ค' : 'แพ็ค'} × ฿{item.unit_price}/{item.product.sale_type === 'per_weight' ? 'กก.' : 'แพ็ค'}
                                        </p>
                                        <p className="text-sm text-gray-500">ยอดประมาณ: ฿{(item.ordered_qty * item.unit_price).toFixed(0)}</p>
                                    </div>
                                    {isWeighed && (
                                        <CheckCircleIcon className="w-8 h-8 text-green-500 flex-shrink-0" />
                                    )}
                                </div>

                                {/* Action Content based on Role */}
                                {!isDriver ? (
                                    <>
                                        {/* Weight/Qty Input & Note */}
                                        <div className="mt-4 bg-gray-50 rounded-xl p-4 space-y-3">
                                            <div className="flex items-end gap-3">
                                                <div className="flex-1">
                                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                                        {item.product.sale_type === 'per_weight' ? 'น้ำหนักจริง (กก.)' : 'จำนวนจริง (แพ็ค)'}
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step={item.product.sale_type === 'per_weight' ? "0.01" : "1"}
                                                        min="0"
                                                        value={weightInputs[item.id] || ''}
                                                        onChange={e => setWeightInputs(prev => ({ ...prev, [item.id]: e.target.value }))}
                                                        placeholder={item.product.sale_type === 'per_weight' ? "กรอกน้ำหนัก..." : "กรอกจำนวนแพ็ค..."}
                                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl text-lg font-bold text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                    />
                                                </div>

                                                <button
                                                    onClick={() => handleWeighItem(item.id)}
                                                    disabled={savingItemId === item.id}
                                                    className={`px-6 py-3 font-bold rounded-xl text-sm transition-colors flex-shrink-0 mb-0.5 ${savingItemId === item.id
                                                        ? 'bg-gray-300 text-gray-500'
                                                        : isWeighed
                                                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                                            : 'bg-blue-600 text-white hover:bg-blue-700'
                                                        }`}
                                                >
                                                    {savingItemId === item.id ? '...' : isWeighed ? '✓ อัปเดต' : '⚖️ บันทึก'}
                                                </button>
                                            </div>

                                            {/* Note text area */}
                                            <div>
                                                <textarea
                                                    value={noteInputs[item.id] || ''}
                                                    onChange={e => setNoteInputs(prev => ({ ...prev, [item.id]: e.target.value }))}
                                                    placeholder="หมายเหตุ (เช่น สินค้าไม่พอ/ซาก/เปลี่ยน...)"
                                                    className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-none"
                                                    rows={1}
                                                />
                                            </div>

                                            {isWeighed && (
                                                <div className="mt-1 pt-3 border-t border-gray-200 flex justify-between text-sm font-medium">
                                                    <span className="text-green-700">{item.product.sale_type === 'per_weight' ? 'ชั่งได้:' : 'สรุปจำนวน:'} {item.actual_weight} {item.product.sale_type === 'per_weight' ? 'กก.' : 'แพ็ค'}</span>
                                                    <span className="text-green-700 font-bold">ราคาจริง: ฿{item.final_price?.toFixed(2)}</span>
                                                </div>
                                            )}
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        {/* Read Only for Driver */}
                                        {isWeighed && (
                                            <div className="mt-4 bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                                                <div className="flex justify-between font-medium">
                                                    <span className="text-gray-600">จัดเตรียมไปแล้ว:</span>
                                                    <span className="text-gray-900 font-bold">{item.actual_weight} {item.product.sale_type === 'per_weight' ? 'กก.' : 'แพ็ค'}</span>
                                                </div>
                                                {item.note && (
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600">หมายเหตุ:</span>
                                                        <span className="text-red-600 max-w-[60%] text-right">{item.note}</span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Action Buttons */}
            <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 p-4 z-50">
                <div className="max-w-3xl mx-auto flex gap-3">
                    {order.status === 'PENDING' && !isDriver && (
                        <button onClick={() => handleStatusUpdate('PREPARING')} className="flex-1 py-4 bg-orange-500 text-white font-bold rounded-2xl hover:bg-orange-600 transition-colors shadow-lg">
                            🔪 รับงาน — เริ่มตัดแต่ง/ชั่ง
                        </button>
                    )}
                    {order.status === 'PREPARING' && !isDriver && (
                        <button
                            onClick={() => {
                                if (!allWeighed) { setAlertDialog({ open: true, title: 'ยังชั่งไม่ครบ!', message: `เหลืออีก ${order.items.length - weighedCount} รายการที่ยังไม่ได้ชั่ง`, variant: 'warning' }); return; }
                                handleStatusUpdate('ADJUSTMENT');
                            }}
                            className={`flex-1 py-4 font-bold rounded-2xl transition-colors shadow-lg ${allWeighed ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-500'}`}
                        >
                            💰 ชั่งครบแล้ว — สรุปยอด
                        </button>
                    )}
                    {order.status === 'ADJUSTMENT' && isDriver && (
                        <button onClick={() => handleStatusUpdate('DELIVERING')} className="flex-1 py-4 bg-purple-600 text-white font-bold rounded-2xl hover:bg-purple-700 transition-colors shadow-lg">
                            🚚 เริ่มจัดส่ง
                        </button>
                    )}
                    {order.status === 'DELIVERING' && isDriver && (
                        <button onClick={() => handleStatusUpdate('COMPLETED')} className="flex-1 py-4 bg-green-600 text-white font-bold rounded-2xl hover:bg-green-700 transition-colors shadow-lg">
                            ✅ ส่งสำเร็จ
                        </button>
                    )}
                </div>
            </div>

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
                                <button onClick={() => setDriverModal(false)} className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors">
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

            {/* Alert Dialog */}
            <ConfirmDialog
                open={alertDialog.open}
                title={alertDialog.title}
                message={alertDialog.message}
                variant={alertDialog.variant}
                showCancel={false}
                confirmText="ตกลง"
                onConfirm={() => setAlertDialog(d => ({ ...d, open: false }))}
                onCancel={() => setAlertDialog(d => ({ ...d, open: false }))}
            />
        </div>
    );
}
