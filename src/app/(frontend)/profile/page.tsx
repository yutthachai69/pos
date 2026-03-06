'use client';
import Link from 'next/link';
import { TruckIcon, ClipboardDocumentListIcon, ArrowsRightLeftIcon, CheckCircleIcon, Cog6ToothIcon, ClipboardDocumentCheckIcon } from '@heroicons/react/24/outline';
import { useSession, signOut } from "next-auth/react";
import { useEffect, useMemo, useState } from 'react';
import { STATUS_STEPS, getStatusConfig, type OrderStatusKey } from '@/lib/orderStatus';

interface OrderItem {
    id: number;
    ordered_qty: number;
    unit_price: number;
    actual_weight: number | null;
    final_price: number | null;
    note: string | null;
    product: { name: string; sale_type: string };
}

interface LatestOrder {
    id: number;
    order_number: string;
    status: string;
    estimated_total: number;
    final_total: number | null;
    delivery_fee: number;
    buffer_amount: number;
    refund_amount: number | null;
    created_at: string;
    items: OrderItem[];
    delivery_slot: { name: string; start_time: string; end_time: string } | null;
}

const roleLabels: Record<string, string> = {
    ADMIN: 'ผู้ดูแลระบบ (Admin)',
    OPS: 'พนักงานคลัง (Ops)',
    DRIVER: 'คนขับ (Driver)',
    CUSTOMER: 'ลูกค้ารายย่อย (B2C)',
};

export default function ProfilePage() {
    const { data: session, status: authStatus } = useSession();
    const role = session?.user?.role || 'CUSTOMER';
    const [latestOrder, setLatestOrder] = useState<LatestOrder | null>(null);
    const [loadingLatest, setLoadingLatest] = useState(false);

    const latestOrderId = latestOrder?.id ?? null;

    useEffect(() => {
        if (authStatus !== 'authenticated' || role !== 'CUSTOMER') return;
        let cancelled = false;
        setLoadingLatest(true);
        fetch('/api/orders')
            .then(async res => {
                if (!res.ok) throw new Error('Failed to fetch orders');
                return (await res.json()) as LatestOrder[];
            })
            .then(orders => {
                if (cancelled) return;
                setLatestOrder(orders[0] ?? null);
            })
            .catch(() => {
                if (cancelled) return;
                setLatestOrder(null);
            })
            .finally(() => {
                if (cancelled) return;
                setLoadingLatest(false);
            });
        return () => { cancelled = true; };
    }, [authStatus, role]);

    useEffect(() => {
        if (authStatus !== 'authenticated' || role !== 'CUSTOMER') return;
        if (!latestOrderId) return;

        let cancelled = false;

        const refetch = () => {
            fetch(`/api/orders/${latestOrderId}`)
                .then(async res => {
                    if (!res.ok) throw new Error('Failed to fetch order');
                    return (await res.json()) as LatestOrder;
                })
                .then(order => {
                    if (cancelled) return;
                    setLatestOrder(order);
                })
                .catch(() => { });
        };

        // Poll to simulate "real-time" updates during preparing/delivery
        const interval = setInterval(refetch, 5000);
        refetch();

        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [authStatus, latestOrderId, role]);

    const stepInfo = useMemo(() => {
        if (!latestOrder) return null;
        const current = getStatusConfig(latestOrder.status);
        const currentStep = Math.max(1, Math.min(STATUS_STEPS.length, current.step));
        const progressPct = STATUS_STEPS.length <= 1 ? 0 : ((currentStep - 1) / (STATUS_STEPS.length - 1)) * 100;
        return { currentStep, progressPct };
    }, [latestOrder]);

    const totals = useMemo(() => {
        if (!latestOrder) return null;
        const estimatedPaid = latestOrder.estimated_total + latestOrder.delivery_fee + latestOrder.buffer_amount;
        const actualItemsTotal = latestOrder.final_total ?? latestOrder.estimated_total;
        const actualPaid = actualItemsTotal + latestOrder.delivery_fee;
        const computedRefund = Math.max(0, estimatedPaid - actualPaid);
        return {
            estimatedPaid,
            actualItemsTotal,
            actualPaid,
            refund: latestOrder.refund_amount ?? (latestOrder.final_total != null ? computedRefund : null),
        };
    }, [latestOrder]);

    return (
        <div className="max-w-4xl mx-auto space-y-8">

            {/* User Header */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold uppercase ${role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                        role === 'OPS' ? 'bg-blue-100 text-blue-700' :
                            'bg-primary-100 text-primary-700'
                        }`}>
                        {session?.user?.email?.charAt(0) || 'U'}
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 font-prompt">คุณ {session?.user?.name || 'ผู้ใช้'}</h1>
                        <p className="text-gray-500">{session?.user?.email} • {roleLabels[role]}</p>
                    </div>
                </div>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                    role === 'OPS' ? 'bg-blue-100 text-blue-700' :
                        'bg-primary-100 text-primary-700'
                    }`}>
                    {role}
                </span>
            </div>

            {/* Role-Based Dashboard Link */}
            {role === 'ADMIN' && (
                <Link href="/admin" className="block bg-gradient-to-r from-purple-600 to-purple-400 text-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Cog6ToothIcon className="w-10 h-10" />
                            <div>
                                <h2 className="text-xl font-bold font-prompt">ไปหน้า Admin Dashboard</h2>
                                <p className="text-purple-100 text-sm">จัดการสินค้า รอบส่ง และดูยอดขาย</p>
                            </div>
                        </div>
                        <span className="text-3xl">&rarr;</span>
                    </div>
                </Link>
            )}

            {role === 'OPS' && (
                <Link href="/ops" className="block bg-gradient-to-r from-blue-600 to-blue-400 text-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <ClipboardDocumentCheckIcon className="w-10 h-10" />
                            <div>
                                <h2 className="text-xl font-bold font-prompt">ไปหน้า Ops Dashboard</h2>
                                <p className="text-blue-100 text-sm">จัดของ ชั่งน้ำหนัก และจัดส่ง</p>
                            </div>
                        </div>
                        <span className="text-3xl">&rarr;</span>
                    </div>
                </Link>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Left Column: Tracking (Customer only) */}
                {role === 'CUSTOMER' && (
                    <div className="lg:col-span-2 space-y-6">
                        <h2 className="text-xl font-bold text-gray-900 font-prompt flex items-center gap-2">
                            <TruckIcon className="w-6 h-6 text-primary-600" />
                            ติดตามสถานะคำสั่งซื้อล่าสุด
                        </h2>

                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-primary-200">
                            {loadingLatest ? (
                                <div className="text-center py-10 text-gray-400 text-sm">กำลังโหลดออเดอร์ล่าสุด...</div>
                            ) : !latestOrder ? (
                                <div className="text-center py-10 space-y-3">
                                    <p className="text-gray-500 font-medium">ยังไม่มีคำสั่งซื้อ</p>
                                    <Link href="/" className="inline-block px-4 py-2 rounded-xl bg-primary-600 text-white font-bold hover:bg-primary-700 transition-colors">
                                        ไปเลือกซื้อสินค้า
                                    </Link>
                                </div>
                            ) : (
                                <>
                                    <div className="flex justify-between items-start mb-6 border-b pb-4">
                                        <div>
                                            <span className="text-sm text-gray-500">หมายเลขคำสั่งซื้อ</span>
                                            <h3 className="text-lg font-bold font-prompt text-gray-900">{latestOrder.order_number}</h3>
                                            <p className="text-xs text-gray-400 mt-1">
                                                {new Date(latestOrder.created_at).toLocaleString('th-TH')}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-sm text-gray-500">รอบจัดส่ง</span>
                                            {latestOrder.delivery_slot ? (
                                                <p className="font-medium text-primary-700">
                                                    {latestOrder.delivery_slot.name} ({latestOrder.delivery_slot.start_time} - {latestOrder.delivery_slot.end_time})
                                                </p>
                                            ) : (
                                                <p className="font-medium text-gray-400">ยังไม่ระบุรอบ</p>
                                            )}
                                            <Link href={`/orders/${latestOrder.id}`} className="text-xs text-primary-600 font-bold hover:underline">
                                                ดูรายละเอียด
                                            </Link>
                                        </div>
                                    </div>

                                    {/* Stepper (from real status) */}
                                    <div className="relative mb-8">
                                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 rounded-full"></div>
                                        <div
                                            className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary-500 rounded-full transition-all"
                                            style={{ width: `${stepInfo?.progressPct ?? 0}%` }}
                                        />
                                        <div className="relative flex justify-between">
                                            {(STATUS_STEPS as OrderStatusKey[]).map((key, idx) => {
                                                const config = getStatusConfig(key);
                                                const isDoneOrCurrent = (stepInfo?.currentStep ?? 1) >= idx + 1;
                                                return (
                                                    <div key={key} className="flex flex-col items-center">
                                                        <div
                                                            className={`w-8 h-8 rounded-full flex items-center justify-center z-10 font-bold ${isDoneOrCurrent
                                                                ? 'bg-primary-500 text-white border-4 border-primary-100 shadow-lg'
                                                                : 'bg-gray-200 text-gray-400'
                                                                }`}
                                                        >
                                                            {idx === 0 && isDoneOrCurrent ? <CheckCircleIcon className="w-5 h-5" /> : idx + 1}
                                                        </div>
                                                        <span className={`text-[11px] font-bold mt-2 ${isDoneOrCurrent ? 'text-primary-700' : 'text-gray-500'}`}>
                                                            {config.label}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Order Items Update */}
                                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                                        <h4 className="font-bold text-blue-900 text-sm mb-3 flex items-center gap-1">
                                            <ArrowsRightLeftIcon className="w-4 h-4" /> อัปเดตน้ำหนัก/ยอดจริง (อัปเดตทุก 5 วิ)
                                        </h4>
                                        <div className="space-y-3">
                                            {latestOrder.items.map(item => {
                                                const estimatedLine = item.ordered_qty * item.unit_price;
                                                const isFinal = item.final_price != null;
                                                return (
                                                    <div key={item.id} className="flex justify-between items-center bg-white p-3 rounded-lg text-sm shadow-sm">
                                                        <div>
                                                            <p className="font-medium text-gray-900">{item.product.name}</p>
                                                            <p className="text-xs text-gray-500 pb-1">สั่ง: {item.ordered_qty} แพ็ค (ประเมิน ฿{estimatedLine.toFixed(0)})</p>
                                                        </div>
                                                        <div className="text-right">
                                                            {isFinal ? (
                                                                <div className="animate-fade-in-up">
                                                                    {item.actual_weight != null && (
                                                                        <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-0.5 rounded">
                                                                            {item.product.sale_type === 'per_weight' ? `ชั่งแล้ว: ${item.actual_weight} กก.` : `สรุปแล้ว`}
                                                                        </span>
                                                                    )}
                                                                    <p className="font-bold text-gray-900 mt-1">ยอดจริง: ฿{item.final_price!.toFixed(2)}</p>
                                                                </div>
                                                            ) : (
                                                                <span className="text-gray-400 italic text-xs">รอสรุปยอด...</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Totals (include delivery fee) */}
                                    <div className="mt-4 bg-white rounded-xl p-4 border border-gray-100">
                                        <h4 className="font-bold text-gray-900 text-sm mb-3">💳 สรุปยอด (รวมค่าส่ง)</h4>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">ค่าสินค้า (ประมาณ)</span>
                                                <span className="font-medium text-gray-900">฿{latestOrder.estimated_total.toFixed(0)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">ค่าจัดส่ง</span>
                                                <span className="font-medium text-gray-900">{latestOrder.delivery_fee === 0 ? 'ฟรี!' : `฿${latestOrder.delivery_fee.toFixed(0)}`}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">เงินค้ำประกัน (Buffer)</span>
                                                <span className="font-medium text-gray-900">฿{latestOrder.buffer_amount.toFixed(0)}</span>
                                            </div>
                                            <div className="border-t border-gray-200 pt-2 flex justify-between font-bold">
                                                <span className="text-gray-900">ยอดที่กันวงเงินไว้</span>
                                                <span className="text-primary-700">฿{totals?.estimatedPaid.toFixed(0)}</span>
                                            </div>

                                            {latestOrder.final_total != null && (
                                                <>
                                                    <div className="border-t border-dashed border-gray-200 pt-2 mt-2"></div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600">ค่าสินค้าจริง (หลังชั่ง)</span>
                                                        <span className="font-bold text-gray-900">฿{totals?.actualItemsTotal.toFixed(0)}</span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600">รวมจริง (สินค้า + ค่าส่ง)</span>
                                                        <span className="font-bold text-gray-900">฿{totals?.actualPaid.toFixed(0)}</span>
                                                    </div>
                                                    {totals?.refund != null && totals.refund > 0 && (
                                                        <div className="flex justify-between bg-green-50 rounded-lg px-3 py-2 mt-2">
                                                            <span className="text-green-700 font-bold">💚 ส่วนต่างคืนลูกค้า</span>
                                                            <span className="text-green-700 font-bold">฿{totals.refund.toFixed(0)}</span>
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* Right Column: Menu */}
                <div className={`space-y-4 ${role !== 'CUSTOMER' ? 'lg:col-span-3' : ''}`}>
                    <h2 className="text-xl font-bold text-gray-900 font-prompt">เมนูส่วนตัว</h2>
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        {role === 'CUSTOMER' && (
                            <>
                                <Link href="/orders" className="w-full text-left px-6 py-4 border-b border-gray-100 hover:bg-gray-50 flex items-center gap-3 transition-colors block">
                                    <ClipboardDocumentListIcon className="w-5 h-5 text-gray-400" />
                                    <span className="font-medium text-gray-700">ประวัติการสั่งซื้อ</span>
                                </Link>
                                <Link href="/orders" className="w-full text-left px-6 py-4 border-b border-gray-100 hover:bg-gray-50 flex items-center gap-3 transition-colors block">
                                    <span className="text-xl">🔄</span>
                                    <span className="font-medium text-gray-700">สั่งซื้อรายการเดิม (Re-order)</span>
                                </Link>
                            </>
                        )}
                        {role === 'ADMIN' && (
                            <Link href="/admin" className="w-full text-left px-6 py-4 border-b border-gray-100 hover:bg-gray-50 flex items-center gap-3 transition-colors block">
                                <Cog6ToothIcon className="w-5 h-5 text-purple-500" />
                                <span className="font-medium text-gray-700">ไปหน้า Admin Dashboard</span>
                            </Link>
                        )}
                        {role === 'OPS' && (
                            <Link href="/ops" className="w-full text-left px-6 py-4 border-b border-gray-100 hover:bg-gray-50 flex items-center gap-3 transition-colors block">
                                <ClipboardDocumentCheckIcon className="w-5 h-5 text-blue-500" />
                                <span className="font-medium text-gray-700">ไปหน้า Ops Dashboard</span>
                            </Link>
                        )}
                        <button onClick={() => signOut({ callbackUrl: '/login' })} className="w-full text-left px-6 py-4 hover:bg-gray-50 flex items-center gap-3 transition-colors text-accent-600">
                            <span className="font-medium">ออกจากระบบ</span>
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}
