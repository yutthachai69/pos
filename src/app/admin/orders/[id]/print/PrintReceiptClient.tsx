'use client';

import { useEffect } from 'react';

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
    useEffect(() => {
        // Automatically trigger print dialog when loaded
        const timer = setTimeout(() => {
            window.print();
        }, 500);
        return () => clearTimeout(timer);
    }, []);

    const subtotal = order.final_total ? (order.final_total - order.delivery_fee) : order.estimated_total;
    const finalTotal = order.final_total || (order.estimated_total + order.delivery_fee + order.buffer_amount);

    return (
        <div className="max-w-3xl mx-auto p-8 bg-white text-black font-sans">
            <div className="text-center mb-8 border-b-2 border-black pb-4">
                <h1 className="text-3xl font-bold mb-2">ใบเสร็จรับเงิน / Receipt</h1>
                <h2 className="text-xl font-bold">Fresh Food Store</h2>
                <p className="text-sm">โทร: 08x-xxx-xxxx</p>
                <div className="mt-4 flex justify-between text-sm">
                    <div className="text-left">
                        <p><strong>ชื่อลูกค้า:</strong> {order.user.name}</p>
                        <p><strong>เบอร์โทร:</strong> {order.user.username}</p>
                    </div>
                    <div className="text-right">
                        <p><strong>เลขที่ออเดอร์:</strong> {order.order_number}</p>
                        <p><strong>วันที่:</strong> {new Date(order.created_at).toLocaleDateString('th-TH')}</p>
                    </div>
                </div>
            </div>

            <table className="w-full text-sm mb-6 pb-4 border-b-2 border-dashed border-black">
                <thead>
                    <tr className="border-b border-black text-left">
                        <th className="py-2">รายการสินค้า</th>
                        <th className="py-2 text-right">จำนวน/น้ำหนัก</th>
                        <th className="py-2 text-right">หน่วยละ</th>
                        <th className="py-2 text-right">จำนวนเงิน</th>
                    </tr>
                </thead>
                <tbody>
                    {order.items.map((item) => {
                        const isWeighed = item.product.sale_type === 'per_weight';
                        const qtyString = item.actual_weight !== null
                            ? `${item.actual_weight} ${isWeighed ? 'กก.' : 'แพ็ค'}`
                            : `${item.ordered_qty} แพ็ค (สั่ง)`;

                        const price = item.final_price ?? (item.ordered_qty * item.unit_price);

                        return (
                            <tr key={item.id} className="border-b border-gray-200">
                                <td className="py-2">{item.product.name}</td>
                                <td className="py-2 text-right">{qtyString}</td>
                                <td className="py-2 text-right">฿{item.unit_price}</td>
                                <td className="py-2 text-right">฿{price.toFixed(2)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <div className="flex justify-end text-sm">
                <div className="w-64 space-y-2">
                    <div className="flex justify-between">
                        <span>รวมเป็นเงิน (Subtotal):</span>
                        <span>฿{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>ค่าจัดส่ง (Delivery):</span>
                        <span>฿{order.delivery_fee.toFixed(2)}</span>
                    </div>
                    {order.final_total === null && (
                        <div className="flex justify-between text-gray-500 text-xs">
                            <span>ยอดเผื่อน้ำหนักเกิน:</span>
                            <span>฿{order.buffer_amount.toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex justify-between font-bold text-lg pt-2 border-t border-black">
                        <span>ยอดสุทธิ (Net Total):</span>
                        <span>฿{finalTotal.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            <div className="mt-12 text-center text-sm text-gray-600">
                <p>ขอบคุณที่ใช้บริการ / Thank you for shopping with us!</p>
                <div className="mt-8 pt-8 flex justify-center d-print-none">
                    <button
                        onClick={() => window.print()}
                        className="px-6 py-2 bg-blue-600 text-white rounded font-bold hover:bg-blue-700"
                    >
                        🖨️ พิมพ์อีกครั้ง
                    </button>
                    <button
                        onClick={() => window.close()}
                        className="px-6 py-2 ml-4 bg-gray-200 text-gray-800 rounded font-bold hover:bg-gray-300"
                    >
                        ❌ ปิดหน้าต่าง
                    </button>
                </div>
            </div>

            <style jsx global>{`
                @media print {
                    .d-print-none {
                        display: none !important;
                    }
                    body {
                        background-color: white;
                    }
                    * {
                        color: black !important;
                    }
                }
            `}</style>
        </div>
    );
}
