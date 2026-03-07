'use client';

import { useEffect } from 'react';
import { PrinterIcon } from '@heroicons/react/24/outline';

interface OrderItem {
    id: number;
    product: { name: string; sale_type: string };
    ordered_qty: number;
    unit_price: number;
    actual_weight: number | null;
    final_price: number | null;
}

interface Order {
    id: number;
    order_number: string;
    created_at: string;
    estimated_total: number;
    delivery_fee: number;
    buffer_amount: number;
    final_total: number | null;
    user: { name: string; username: string };
    items: OrderItem[];
}

export default function PrintReceiptClient({ order }: { order: Order }) {

    const subtotal = order.final_total ? (order.final_total - order.delivery_fee) : order.estimated_total;
    const finalTotal = order.final_total || (order.estimated_total + order.delivery_fee + order.buffer_amount);

    const isPos = order.order_number.startsWith('POS');

    // Auto-trigger print on load for POS efficiency
    useEffect(() => {
        const timer = setTimeout(() => {
            window.print();
        }, 500);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="receipt-container mx-auto bg-white text-black font-mono text-sm leading-tight p-2 sm:p-4 max-w-[80mm] sm:max-w-md">
            <div className="text-center mb-4 pb-2 border-b border-black">
                <h1 className="text-lg font-black uppercase">Fresh Food Store</h1>
                <p className="text-[10px]">สาขา: สำนักงานใหญ่</p>
                <p className="text-[10px]">โทร: 08x-xxx-xxxx</p>
            </div>

            <div className="mb-4 text-[11px] space-y-1">
                <div className="flex justify-between">
                    <span>วันที่:</span>
                    <span>{new Date(order.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}</span>
                </div>
                <div className="flex justify-between">
                    <span>เลขที่:</span>
                    <span className="font-bold">{order.order_number}</span>
                </div>
                <div className="flex justify-between border-t border-gray-100 pt-1">
                    <span>ลูกค้า:</span>
                    <span>{order.user.name}</span>
                </div>
                {order.user.username !== 'guest' && (
                    <div className="flex justify-between">
                        <span>ID:</span>
                        <span>{order.user.username}</span>
                    </div>
                )}
            </div>

            <table className="w-full text-[11px] mb-4 border-b border-black border-dashed">
                <thead>
                    <tr className="border-b border-black text-left">
                        <th className="py-1">รายการ</th>
                        <th className="py-1 text-right">จำนวน</th>
                        <th className="py-1 text-right">รวม</th>
                    </tr>
                </thead>
                <tbody>
                    {order.items.map((item) => {
                        const isWeighed = item.product.sale_type === 'per_weight';
                        const qty = item.actual_weight !== null ? item.actual_weight : item.ordered_qty;
                        const qtyString = `${qty}${isWeighed ? 'kg' : ''}`;

                        const price = item.final_price ?? Math.round(qty * item.unit_price * 100) / 100;

                        return (
                            <tr key={item.id} className="align-top">
                                <td className="py-1 pr-2">
                                    <div className="font-bold">{item.product.name}</div>
                                    <div className="text-[9px] text-gray-500">@{item.unit_price.toLocaleString()}</div>
                                </td>
                                <td className="py-1 text-right whitespace-nowrap">{qtyString}</td>
                                <td className="py-1 text-right">{price.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                    <span>ยอดรวม (Subtotal):</span>
                    <span>{subtotal.toLocaleString()}</span>
                </div>
                {order.delivery_fee > 0 && (
                    <div className="flex justify-between">
                        <span>ค่าจัดส่ง (Delivery):</span>
                        <span>{order.delivery_fee.toLocaleString()}</span>
                    </div>
                )}
                {!isPos && order.buffer_amount > 0 && order.final_total === null && (
                    <div className="flex justify-between text-gray-500 italic">
                        <span>ยอดเผื่อ/มัดจำ:</span>
                        <span>{order.buffer_amount.toLocaleString()}</span>
                    </div>
                )}
                <div className="flex justify-between font-black text-sm pt-2 border-t border-black">
                    <span>ยอดสุทธิ (TOTAL):</span>
                    <span>฿{finalTotal.toLocaleString()}</span>
                </div>
            </div>

            <div className="mt-6 text-center text-[10px] space-y-1 pb-4">
                <p className="font-bold">*** ขอบคุณที่ใช้บริการ ***</p>
                <p>ราคาทั้งหมดรวมภาษีมูลค่าเพิ่มแล้ว</p>
            </div>

            <div className="mt-8 flex flex-col gap-2 d-print-none">
                <button
                    onClick={() => window.print()}
                    className="w-full py-3 bg-primary-600 text-white rounded-xl font-bold flex items-center justify-center gap-2"
                >
                    <PrinterIcon className="w-5 h-5" /> พิมพ์ใบเสร็จ
                </button>
                <button
                    onClick={() => window.close()}
                    className="w-full py-3 bg-gray-100 text-gray-600 rounded-xl font-bold"
                >
                    ปิดหน้าต่าง
                </button>
            </div>

            <style jsx global>{`
                @media print {
                    @page {
                        margin: 0;
                        size: 80mm auto; /* Default to 80mm, browser adjusts for 58mm */
                    }
                    body {
                        margin: 0;
                        padding: 0;
                        width: 100%;
                        background: white;
                    }
                    .receipt-container {
                        width: 100% !important;
                        max-width: none !important;
                        padding: 2mm !important;
                        margin: 0 !important;
                        box-shadow: none !important;
                        border: none !important;
                    }
                    .d-print-none {
                        display: none !important;
                    }
                    * {
                        color: black !important;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                }
            `}</style>
        </div>
    );
}
