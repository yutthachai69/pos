'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { ArrowLeftIcon, PhoneIcon } from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { getStatusConfig, STATUS_STEPS, type OrderStatusKey } from '@/lib/orderStatus';

interface OrderItem {
    id: number;
    ordered_qty: number;
    unit_price: number;
    actual_weight: number | null;
    final_price: number | null;
    note: string | null;
    product: {
        name: string;
        image: string | null;
    };
}

interface OrderDetail {
    id: number;
    order_number: string;
    status: string;
    estimated_total: number;
    final_total: number | null;
    delivery_fee: number;
    buffer_amount: number;
    refund_amount: number | null;
    driver_phone: string | null;
    note: string | null;
    created_at: string;
    items: OrderItem[];
    delivery_slot: { name: string; start_time: string; end_time: string } | null;
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [order, setOrder] = useState<OrderDetail | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`/api/orders/${id}`)
            .then(res => res.json())
            .then(data => {
                setOrder(data);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="text-center py-16">
                <p className="text-gray-500 text-lg">ไม่พบคำสั่งซื้อ</p>
                <Link href="/orders" className="text-primary-600 underline mt-2 inline-block">กลับหน้าประวัติ</Link>
            </div>
        );
    }

    const statusConfig = getStatusConfig(order.status);
    const currentStep = statusConfig.step;
    const totalPaid = order.estimated_total + order.delivery_fee + order.buffer_amount;
    const actualTotal = order.final_total ?? order.estimated_total;
    const totalActualWithFees = actualTotal + order.delivery_fee;

    return (
        <div className="max-w-3xl mx-auto space-y-6 pb-20">
            {/* Back Navigation */}
            <Link href="/orders" className="inline-flex items-center gap-2 text-gray-500 hover:text-primary-600 text-sm font-medium transition-colors">
                <ArrowLeftIcon className="w-4 h-4" />
                กลับหน้าประวัติ
            </Link>

            {/* Header Card */}
            <div className={`bg-white rounded-2xl shadow-sm border p-6 ${statusConfig.borderColor}`}>
                <div className="flex items-start justify-between mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 font-prompt">{order.order_number}</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            {new Date(order.created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold ${statusConfig.color} ${statusConfig.textColor}`}>
                        {statusConfig.emoji} {statusConfig.label}
                    </span>
                </div>

                {order.delivery_slot && (
                    <div className="bg-gray-50 rounded-xl p-3 text-sm flex items-center gap-2">
                        <span>🕐</span>
                        <span className="font-medium text-gray-700">{order.delivery_slot.name}: {order.delivery_slot.start_time} - {order.delivery_slot.end_time}</span>
                    </div>
                )}

                {/* Status Description */}
                <div className={`mt-4 p-3 rounded-xl ${statusConfig.color} ${statusConfig.textColor} text-sm font-medium`}>
                    {statusConfig.description}
                </div>
            </div>

            {/* Status Stepper */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="relative">
                    {/* Line */}
                    <div className="absolute left-0 top-4 w-full h-1 bg-gray-200 rounded-full"></div>
                    <div
                        className="absolute left-0 top-4 h-1 bg-primary-500 rounded-full transition-all duration-500"
                        style={{ width: `${((currentStep - 1) / (STATUS_STEPS.length - 1)) * 100}%` }}
                    ></div>

                    <div className="relative flex justify-between">
                        {STATUS_STEPS.map((stepKey, idx) => {
                            const stepConfig = getStatusConfig(stepKey);
                            const isCompleted = stepConfig.step < currentStep;
                            const isCurrent = stepConfig.step === currentStep;

                            return (
                                <div key={stepKey} className="flex flex-col items-center" style={{ width: '20%' }}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center z-10 font-bold text-sm
                                        ${isCompleted ? 'bg-primary-500 text-white' :
                                            isCurrent ? 'bg-primary-500 text-white border-4 border-primary-100 shadow-lg' :
                                                'bg-gray-200 text-gray-400'}`}
                                    >
                                        {isCompleted ? <CheckCircleIcon className="w-5 h-5" /> : stepConfig.emoji}
                                    </div>
                                    <span className={`text-[10px] mt-2 text-center leading-tight font-medium ${isCurrent ? 'text-primary-700 font-bold' :
                                            isCompleted ? 'text-primary-600' : 'text-gray-400'
                                        }`}>
                                        {stepConfig.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Section 1: Item List */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h2 className="font-bold text-gray-900 font-prompt">รายการสินค้า ({order.items.length} รายการ)</h2>
                </div>
                <div className="divide-y divide-gray-100">
                    {order.items.map(item => (
                        <div key={item.id} className="p-4 sm:p-6 flex items-start gap-4">
                            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center text-2xl flex-shrink-0">
                                {item.product.image || '📦'}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 text-sm">{item.product.name}</p>
                                <div className="mt-1 space-y-0.5">
                                    <p className="text-xs text-gray-500">สั่ง {item.ordered_qty} แพ็ค × ฿{item.unit_price}/กก.</p>
                                    {item.actual_weight !== null && (
                                        <p className="text-xs text-green-600 font-medium">
                                            ✓ ชั่งได้จริง: {item.actual_weight} กก.
                                        </p>
                                    )}
                                    {item.note && (
                                        <p className="text-xs text-orange-600">📝 {item.note}</p>
                                    )}
                                </div>
                            </div>
                            <div className="text-right flex-shrink-0">
                                {item.final_price !== null ? (
                                    <>
                                        <p className="text-xs text-gray-400 line-through">฿{(item.ordered_qty * item.unit_price).toFixed(0)}</p>
                                        <p className="font-bold text-gray-900">฿{item.final_price.toFixed(2)}</p>
                                    </>
                                ) : (
                                    <>
                                        <p className="font-bold text-gray-900">฿{(item.ordered_qty * item.unit_price).toFixed(0)}</p>
                                        {order.status !== 'PENDING' && (
                                            <p className="text-xs text-gray-400 italic">รอชั่ง...</p>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Section 2: Payment Summary */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h2 className="font-bold text-gray-900 font-prompt">💳 สรุปยอดเงิน</h2>
                </div>
                <div className="p-6 space-y-3 text-sm">
                    <div className="flex justify-between">
                        <span className="text-gray-600">ค่าสินค้า (ประมาณการ)</span>
                        <span className="text-gray-900">฿{order.estimated_total.toFixed(0)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">ค่าจัดส่ง</span>
                        <span className="text-gray-900">{order.delivery_fee === 0 ? 'ฟรี!' : `฿${order.delivery_fee.toFixed(0)}`}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">เงินค้ำประกัน (Buffer)</span>
                        <span className="text-gray-900">฿{order.buffer_amount.toFixed(0)}</span>
                    </div>
                    <div className="border-t border-gray-200 pt-3 flex justify-between font-medium">
                        <span className="text-gray-700">รวมยอดที่จ่ายไป</span>
                        <span className="text-gray-900">฿{totalPaid.toFixed(0)}</span>
                    </div>

                    {order.final_total !== null && (
                        <>
                            <div className="border-t border-dashed border-gray-200 pt-3 mt-3"></div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">มูลค่าสินค้าจริง (หลังชั่ง)</span>
                                <span className="font-bold text-gray-900">฿{order.final_total.toFixed(0)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">รวมจริง (สินค้า + ค่าส่ง)</span>
                                <span className="font-bold text-gray-900">฿{totalActualWithFees.toFixed(0)}</span>
                            </div>
                            {order.refund_amount !== null && order.refund_amount > 0 && (
                                <div className="flex justify-between bg-green-50 -mx-6 px-6 py-3 mt-2 rounded-none">
                                    <span className="text-green-700 font-medium">💚 ส่วนต่างคืนลูกค้า</span>
                                    <span className="font-bold text-green-700">฿{order.refund_amount.toFixed(0)}</span>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Section 3: Action Buttons (status-dependent) */}
            <div className="space-y-3">
                {order.status === 'PENDING' && (
                    <>
                        <button className="w-full py-4 bg-yellow-500 text-white font-bold rounded-2xl text-center hover:bg-yellow-600 transition-colors shadow-sm">
                            📸 แจ้งโอนเงิน
                        </button>
                        <button className="w-full py-4 bg-white text-gray-700 font-medium rounded-2xl text-center border border-gray-200 hover:bg-gray-50 transition-colors">
                            ✏️ แก้ไขรายการ
                        </button>
                    </>
                )}

                {order.status === 'DELIVERING' && order.driver_phone && (
                    <a href={`tel:${order.driver_phone}`} className="w-full py-4 bg-purple-600 text-white font-bold rounded-2xl text-center hover:bg-purple-700 transition-colors shadow-sm flex items-center justify-center gap-2">
                        <PhoneIcon className="w-5 h-5" />
                        โทรหาคนขับ ({order.driver_phone})
                    </a>
                )}

                {order.status === 'COMPLETED' && (
                    <>
                        <button className="w-full py-4 bg-primary-600 text-white font-bold rounded-2xl text-center hover:bg-primary-700 transition-colors shadow-sm">
                            🔄 สั่งซ้ำ (Re-order)
                        </button>
                        <button className="w-full py-4 bg-white text-red-600 font-medium rounded-2xl text-center border border-red-200 hover:bg-red-50 transition-colors">
                            ⚠️ แจ้งปัญหาสินค้า
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
