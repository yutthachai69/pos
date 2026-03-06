'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCart } from '@/context/CartContext';
import { ShoppingBagIcon, TruckIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import ConfirmDialog from '@/components/ConfirmDialog';

interface DeliverySlot {
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    cutoff_time: string;
}

export default function CheckoutPage() {
    const router = useRouter();
    const { status: authStatus } = useSession();
    const { items, estimatedTotal, totalItems, clearCart } = useCart();

    const [slots, setSlots] = useState<DeliverySlot[]>([]);
    const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [orderSuccess, setOrderSuccess] = useState<{ orderNumber: string; orderId: number } | null>(null);
    const [errorDialog, setErrorDialog] = useState(false);

    const deliveryFee = estimatedTotal >= 500 ? 0 : 50;
    const bufferAmount = Math.ceil(estimatedTotal * 0.15);
    const grandTotal = estimatedTotal + deliveryFee + bufferAmount;

    useEffect(() => {
        fetch('/api/delivery-slots')
            .then(res => res.json())
            .then(data => {
                setSlots(data);
                if (data.length > 0) setSelectedSlotId(data[0].id);
            });
    }, []);

    // Redirect to login if not authenticated
    useEffect(() => {
        if (authStatus === 'unauthenticated') {
            router.push('/login?callbackUrl=/checkout');
        }
    }, [authStatus, router]);

    const handleSubmitOrder = async () => {
        if (items.length === 0 || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const res = await fetch('/api/orders/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        items: items.map(item => ({
                            productId: item.productId,
                            qty: item.qty,
                        })),
                        deliverySlotId: selectedSlotId,
                        note: note || null,
                    }),
            });

            if (!res.ok) throw new Error('Failed to create order');

            const order = await res.json();
            setOrderSuccess({ orderNumber: order.order_number, orderId: order.id });
            clearCart();
        } catch (err) {
            setErrorDialog(true);
        } finally {
            setIsSubmitting(false);
        }
    };

    // ✅ Success Screen
    if (orderSuccess) {
        return (
            <div className="max-w-xl mx-auto text-center py-16 space-y-6">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircleIcon className="w-12 h-12 text-green-600" />
                </div>
                <h1 className="text-3xl font-bold text-gray-900 font-prompt">สั่งซื้อสำเร็จ! 🎉</h1>
                <p className="text-gray-500">
                    หมายเลขคำสั่งซื้อ: <span className="font-bold text-gray-900">{orderSuccess.orderNumber}</span>
                </p>
                <p className="text-gray-500 text-sm">
                    ระบบจะเริ่มเตรียมสินค้าเมื่อถึงเวลาตัดรอบ<br />
                    คุณสามารถติดตามสถานะได้ที่หน้าประวัติการสั่งซื้อ
                </p>
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                    <Link href={`/orders/${orderSuccess.orderId}`} className="flex-1 py-4 bg-primary-600 text-white font-bold rounded-2xl text-center hover:bg-primary-700 transition-colors">
                        📦 ดูสถานะคำสั่งซื้อ
                    </Link>
                    <Link href="/" className="flex-1 py-4 bg-white text-gray-700 font-medium rounded-2xl text-center border border-gray-200 hover:bg-gray-50 transition-colors">
                        🛒 กลับหน้าร้าน
                    </Link>
                </div>
            </div>
        );
    }

    // Empty cart
    if (items.length === 0 && !orderSuccess) {
        return (
            <div className="max-w-xl mx-auto text-center py-16 space-y-4">
                <ShoppingBagIcon className="w-16 h-16 mx-auto text-gray-300" />
                <h1 className="text-2xl font-bold text-gray-900 font-prompt">ตะกร้าว่างเปล่า</h1>
                <p className="text-gray-500">เลือกสินค้าก่อนมาหน้าชำระเงินนะ</p>
                <Link href="/" className="inline-block mt-4 px-6 py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors">
                    กลับหน้าร้าน
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6 pb-20">
            <h1 className="text-2xl font-bold text-gray-900 font-prompt flex items-center gap-2">
                <ShoppingBagIcon className="w-7 h-7 text-primary-600" />
                ยืนยันคำสั่งซื้อ
            </h1>

            {/* Order Items Summary */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h2 className="font-bold text-gray-900">🛒 รายการสินค้า ({totalItems} รายการ)</h2>
                </div>
                <div className="divide-y divide-gray-100">
                    {items.map(item => (
                        <div key={item.productId} className="px-6 py-4 flex items-center gap-4">
                            <span className="text-2xl w-10 text-center">{item.image}</span>
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 text-sm truncate">{item.name}</p>
                                <p className="text-xs text-gray-500">{item.qty} แพ็ค × ฿{item.price}/{item.unit}</p>
                            </div>
                            <span className="font-bold text-gray-900">฿{(item.price * item.qty).toFixed(0)}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Delivery Slot Selection */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h2 className="font-bold text-gray-900 flex items-center gap-2">
                        <TruckIcon className="w-5 h-5 text-primary-600" />
                        เลือกรอบจัดส่ง
                    </h2>
                </div>
                <div className="p-6 space-y-3">
                    {slots.map(slot => (
                        <label
                            key={slot.id}
                            className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-colors ${selectedSlotId === slot.id
                                ? 'border-primary-500 bg-primary-50'
                                : 'border-gray-200 hover:border-gray-300'
                                }`}
                        >
                            <input
                                type="radio"
                                name="deliverySlot"
                                value={slot.id}
                                checked={selectedSlotId === slot.id}
                                onChange={() => setSelectedSlotId(slot.id)}
                                className="text-primary-600 focus:ring-primary-500"
                            />
                            <div>
                                <p className="font-bold text-gray-900">{slot.name}</p>
                                <p className="text-sm text-gray-500">เวลาส่ง: {slot.start_time} - {slot.end_time} • ตัดรอบ: {slot.cutoff_time}</p>
                            </div>
                        </label>
                    ))}
                </div>
            </div>

            {/* Note */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h2 className="font-bold text-gray-900">📝 หมายเหตุ (ถ้ามี)</h2>
                </div>
                <div className="p-6">
                    <textarea
                        value={note}
                        onChange={e => setNote(e.target.value)}
                        placeholder="เช่น ฝากไว้หน้าบ้าน, ต้องการหั่นชิ้นเล็ก..."
                        className="w-full border border-gray-300 rounded-xl p-4 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                        rows={3}
                    />
                </div>
            </div>

            {/* Payment Summary */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h2 className="font-bold text-gray-900">💳 สรุปยอดชำระ</h2>
                </div>
                <div className="p-6 space-y-3 text-sm">
                    <div className="flex justify-between">
                        <span className="text-gray-600">ค่าสินค้า (ประมาณ)</span>
                        <span>฿{estimatedTotal.toFixed(0)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">ค่าจัดส่ง</span>
                        <span>{deliveryFee === 0 ? <span className="text-green-600 font-medium">ฟรี!</span> : `฿${deliveryFee}`}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">เงินค้ำประกันน้ำหนัก</span>
                        <span>฿{bufferAmount}</span>
                    </div>
                    <div className="border-t border-gray-200 pt-3 flex justify-between font-bold text-base">
                        <span>รวมยอดทั้งหมด</span>
                        <span className="text-primary-600">฿{grandTotal.toFixed(0)}</span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-2">
                        * ยอดจริงอาจเปลี่ยนแปลงหลังชั่งน้ำหนัก ส่วนต่างจะคืนเข้า Wallet
                    </p>
                </div>
            </div>

            {/* Submit Button */}
            <button
                onClick={handleSubmitOrder}
                disabled={isSubmitting || items.length === 0}
                className={`w-full py-5 font-bold rounded-2xl text-lg text-center transition-colors shadow-lg ${isSubmitting
                    ? 'bg-gray-400 text-white cursor-not-allowed'
                    : 'bg-primary-600 text-white hover:bg-primary-700 shadow-primary-600/30'
                    }`}
            >
                {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                        <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                        กำลังดำเนินการ...
                    </span>
                ) : (
                    `✅ ยืนยันสั่งซื้อ — ฿${grandTotal.toFixed(0)}`
                )}
            </button>

            <ConfirmDialog
                open={errorDialog}
                title="สั่งซื้อไม่สำเร็จ"
                message="เกิดข้อผิดพลาดในการสั่งซื้อ กรุณาลองใหม่อีกครั้ง"
                variant="danger"
                showCancel={false}
                confirmText="ตกลง"
                onConfirm={() => setErrorDialog(false)}
                onCancel={() => setErrorDialog(false)}
            />
        </div>
    );
}
