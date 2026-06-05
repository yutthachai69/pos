'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
    CalendarIcon, 
    ArrowLeftIcon,
    BanknotesIcon,
    CreditCardIcon,
    ComputerDesktopIcon,
    GlobeAltIcon,
    DocumentTextIcon,
    LockClosedIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

interface DailySummary {
    totalSales: number;
    totalOrders: number;
    posSales: number;
    posCount: number;
    onlineSales: number;
    onlineCount: number;
    cashTotal: number;
    transferTotal: number;
    bestSellers: Array<{
        id: number;
        name: string;
        qty: number;
        revenue: number;
        sale_type: string;
    }>;
    orders: Array<{
        id: number;
        order_number: string;
        total: number;
        method: string;
        customer: string;
        time: string;
        isPos: boolean;
    }>;
}

export default function DailyReportPage() {
    const [summary, setSummary] = useState<DailySummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [sortBy, setSortBy] = useState<'REVENUE' | 'QUANTITY'>('REVENUE');
    const [isClosingModalOpen, setIsClosingModalOpen] = useState(false);
    const [actualCash, setActualCash] = useState<string>('');
    const [closingNote, setClosingNote] = useState('');
    const [closingRecord, setClosingRecord] = useState<any>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const safeJson = async (res: Response) => {
        const text = await res.text();
        try { return JSON.parse(text); } catch { return null; }
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const [summaryRes, closingRes] = await Promise.all([
                fetch(`/api/admin/reports/daily?date=${selectedDate}`),
                fetch(`/api/admin/reports/daily/closing?date=${selectedDate}`)
            ]);

            const summaryData = await safeJson(summaryRes);
            const closingData = await safeJson(closingRes);

            if (summaryData && !summaryData.error) setSummary(summaryData);
            if (closingData?.id) {
                setClosingRecord(closingData);
                setActualCash(closingData.actual_cash.toString());
                setClosingNote(closingData.note || '');
            } else {
                setClosingRecord(null);
                setActualCash('');
                setClosingNote('');
            }
        } catch (error) {
            console.error('Fetch error:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [selectedDate]);

    const handleCloseDay = async () => {
        if (!summary) return;
        setIsSubmitting(true);
        
        const systemCash = summary.cashTotal;
        const actualCashNum = parseFloat(actualCash) || 0;
        const diff = actualCashNum - systemCash;

        try {
            const res = await fetch('/api/admin/reports/daily/closing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    date: selectedDate,
                    system_cash: systemCash,
                    actual_cash: actualCashNum,
                    difference: diff,
                    total_sales: summary.totalSales,
                    pos_sales: summary.posSales,
                    online_sales: summary.onlineSales,
                    note: closingNote
                })
            });

            if (res.ok) {
                const data = await res.json();
                setClosingRecord(data);
                setIsClosingModalOpen(false);
                alert('ปิดยอดประจำวันเรียบร้อยแล้ว');
            } else {
                alert('เกิดข้อผิดพลาดในการปิดยอด');
            }
        } catch (error) {
            alert('เกิดข้อผิดพลาด');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading && !summary) {
        return <div className="h-screen flex items-center justify-center animate-pulse"><div className="h-12 w-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div></div>;
    }

    if (!loading && !summary) {
        return (
            <div className="h-screen flex flex-col items-center justify-center gap-4 text-gray-400">
                <span className="text-5xl">⚠️</span>
                <p className="font-bold text-lg">โหลดข้อมูลไม่สำเร็จ</p>
                <button onClick={fetchData} className="px-6 py-2 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700">ลองใหม่</button>
            </div>
        );
    }

    const sortedBestSellers = [...(summary?.bestSellers || [])].sort((a, b) => {
        if (sortBy === 'REVENUE') return b.revenue - a.revenue;
        return b.qty - a.qty;
    });

    return (
        <div className="w-full px-6 space-y-8 pb-20 font-prompt">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Link href="/admin/orders" className="p-2 hover:bg-gray-100 rounded-xl transition-all border border-gray-100 bg-white">
                        <ArrowLeftIcon className="w-5 h-5 text-gray-500" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-black text-gray-900 leading-tight">รายงานสรุปยอดขายประจำวัน</h1>
                        <p className="text-gray-400 text-sm font-medium">ติดตามผลการดำเนินงานแบบเรียลไทม์</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-gray-100 h-[46px]">
                        <CalendarIcon className="w-5 h-5 text-primary-500 ml-2" />
                        <input 
                            type="date" 
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="border-none focus:ring-0 text-sm font-bold text-gray-700 bg-transparent"
                        />
                    </div>

                    {closingRecord ? (
                        <div className="flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2.5 rounded-2xl border border-green-100 shadow-sm h-[46px]">
                            <CheckCircleIcon className="w-5 h-5" />
                            <span className="text-sm font-black tracking-tight">ปิดยอดแล้ว</span>
                        </div>
                    ) : (
                        <button 
                            onClick={() => setIsClosingModalOpen(true)}
                            className="flex items-center gap-2 bg-primary-600 text-white px-6 py-2.5 rounded-2xl hover:bg-primary-700 transition-all shadow-lg shadow-primary-100 font-black text-sm h-[46px]"
                        >
                            <LockClosedIcon className="w-4 h-4" />
                            ปิดยอดวันนี้
                        </button>
                    )}
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card 
                    label="ยอดรวมทั้งหมด" 
                    value={`฿${summary?.totalSales.toLocaleString()}`} 
                    sub={`${summary?.totalOrders} ออเดอร์`} 
                    icon={<BanknotesIcon className="w-6 h-6" />}
                    color="primary"
                />
                <Card 
                    label="หน้าร้าน (POS)" 
                    value={`฿${summary?.posSales.toLocaleString()}`} 
                    sub={`${summary?.posCount} รายการ`} 
                    icon={<ComputerDesktopIcon className="w-6 h-6" />}
                    color="green"
                />
                <Card 
                    label="ออนไลน์ (Store)" 
                    value={`฿${summary?.onlineSales.toLocaleString()}`} 
                    sub={`${summary?.onlineCount} รายการ`} 
                    icon={<GlobeAltIcon className="w-6 h-6" />}
                    color="blue"
                />
                 <Card 
                    label="โอนผ่านธนาคาร" 
                    value={`฿${summary?.transferTotal.toLocaleString()}`} 
                    sub={`รับเงินสด: ฿${summary?.cashTotal.toLocaleString()}`} 
                    icon={<CreditCardIcon className="w-6 h-6" />}
                    color="purple"
                />
            </div>

            {/* Detailed Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Transaction Log */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-black text-gray-800 flex items-center gap-2">
                            <DocumentTextIcon className="w-5 h-5 text-gray-400" />
                            รายการขายวันนี้
                        </h3>
                    </div>
                    <div className="bg-white rounded-3xl shadow-xl shadow-gray-100 border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-gray-50/50 border-b border-gray-100">
                                    <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                        <th className="px-6 py-4">เวลา</th>
                                        <th className="px-6 py-4">เลขที่</th>
                                        <th className="px-6 py-4">ลูกค้า / ช่องทาง</th>
                                        <th className="px-6 py-4">การชำระ</th>
                                        <th className="px-6 py-4 text-right">จำนวนเงิน</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {summary?.orders.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="text-center py-20 text-gray-300 font-bold">ไม่มีรายการในวันนี้</td>
                                        </tr>
                                    ) : (
                                        summary?.orders.map(order => (
                                            <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                                                <td className="px-6 py-4 text-[11px] font-bold text-gray-400">
                                                    {new Date(order.time).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                                                </td>
                                                <td className="px-6 py-4 text-xs font-black text-gray-900 font-mono">
                                                    {order.order_number}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-xs font-bold text-gray-700">{order.customer}</div>
                                                    <div className={`text-[9px] font-black ${order.isPos ? 'text-green-500' : 'text-blue-500'}`}>
                                                        {order.isPos ? '🛒 POS TERMINAL' : '🌐 ONLINE STORE'}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ring-1 ${order.method === 'CASH' ? 'bg-orange-50 text-orange-600 ring-orange-100' : 'bg-green-50 text-green-600 ring-green-100'}`}>
                                                        {order.method === 'CASH' ? 'เงินสด' : 'เงินโอน'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className="text-sm font-black text-gray-900">฿{order.total.toLocaleString()}</span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Performance Mix & Best Sellers */}
                <div className="space-y-8">
                    {/* Best Sellers Ranking */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-black text-gray-800 flex items-center gap-2">
                                <DocumentTextIcon className="w-5 h-5 text-gray-400" />
                                10 อันดับสินค้าขายดี
                            </h3>
                            <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200">
                                <button 
                                    onClick={() => setSortBy('REVENUE')}
                                    className={`px-3 py-1 text-[10px] font-black rounded-md transition-all ${sortBy === 'REVENUE' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                >
                                    ฿ ยอดเงิน
                                </button>
                                <button 
                                    onClick={() => setSortBy('QUANTITY')}
                                    className={`px-3 py-1 text-[10px] font-black rounded-md transition-all ${sortBy === 'QUANTITY' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                >
                                    📦 จำนวน
                                </button>
                            </div>
                        </div>
                        <div className="bg-white rounded-[32px] p-8 shadow-xl shadow-gray-100 border border-gray-100 space-y-6">
                            {sortedBestSellers.length === 0 ? (
                                <p className="text-center py-10 text-gray-300 font-bold">ยังไม่มีข้อมูล</p>
                            ) : (
                                sortedBestSellers.map((product, index) => (
                                    <div key={product.id} className="group flex flex-col gap-2">
                                        <div className="flex justify-between items-end">
                                            <div className="flex items-center gap-3">
                                                <span className={`flex items-center justify-center w-6 h-6 rounded-lg text-[10px] font-black ${index === 0 ? 'bg-yellow-100 text-yellow-700' : index === 1 ? 'bg-gray-100 text-gray-700' : index === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-50 text-gray-400'}`}>
                                                    {index + 1}
                                                </span>
                                                <span className="text-xs font-bold text-gray-700 truncate max-w-[120px]">{product.name}</span>
                                            </div>
                                            <span className="text-[10px] font-black text-primary-600">
                                                {sortBy === 'REVENUE' ? `฿${product.revenue.toLocaleString()}` : `${product.qty} ${product.sale_type === 'per_weight' ? 'KG' : 'ชิ้น'}`}
                                            </span>
                                        </div>
                                        <div className="relative h-2 w-full bg-gray-50 rounded-full overflow-hidden">
                                            <div 
                                                className={`absolute inset-y-0 left-0 bg-primary-500 rounded-full transition-all duration-1000 ${index === 0 ? 'opacity-100' : 'opacity-40'}`}
                                                style={{ 
                                                    width: `${sortBy === 'REVENUE' 
                                                        ? (product.revenue / (sortedBestSellers[0]?.revenue || 1)) * 100 
                                                        : (product.qty / (sortedBestSellers[0]?.qty || 1)) * 100}%` 
                                                }}
                                            ></div>
                                        </div>
                                        <div className="flex justify-between text-[8px] font-black text-gray-400 uppercase tracking-tighter">
                                            <span>
                                                {sortBy === 'REVENUE' 
                                                    ? `${product.qty} ${product.sale_type === 'per_weight' ? 'KG' : 'ชิ้น'}`
                                                    : `รายได้: ฿${product.revenue.toLocaleString()}`
                                                }
                                            </span>
                                            <span>
                                                {sortBy === 'REVENUE'
                                                    ? `${Math.round((product.revenue / (summary?.totalSales || 1)) * 100)}% ของยอดรวม`
                                                    : `อันดับจากจำนวนขาย`
                                                }
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <hr className="border-dashed border-gray-100" />

                    <div className="space-y-4">
                        <h3 className="text-lg font-black text-gray-800">สัดส่วนการชำระเงิน</h3>
                        <div className="bg-white rounded-[32px] p-8 shadow-xl shadow-gray-100 border border-gray-100 space-y-8">
                            <div className="space-y-4">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-black text-gray-400 uppercase tracking-widest">เงินสด vs เงินโอน</span>
                                    <span className="text-sm font-black text-primary-600">{Math.round((summary?.transferTotal || 0) / (summary?.totalSales || 1) * 100)}% โอน</span>
                                </div>
                                <div className="h-6 w-full bg-gray-100 rounded-full overflow-hidden flex shadow-inner">
                                    <div className="h-full bg-orange-400 transition-all duration-1000 shadow-lg" style={{ width: `${(summary?.cashTotal || 0) / (summary?.totalSales || 1) * 100}%` }}></div>
                                    <div className="h-full bg-primary-500 transition-all duration-1000 shadow-lg" style={{ width: `${(summary?.transferTotal || 0) / (summary?.totalSales || 1) * 100}%` }}></div>
                                </div>
                                <div className="flex justify-between pt-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                                        <span className="text-[10px] font-bold text-gray-500">เงินสด (฿{summary?.cashTotal.toLocaleString()})</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 bg-primary-500 rounded-full"></div>
                                        <span className="text-[10px] font-bold text-gray-500">เงินโอน (฿{summary?.transferTotal.toLocaleString()})</span>
                                    </div>
                                </div>
                            </div>
                            <hr className="border-dashed border-gray-100" />
                            <div className="space-y-4 text-center">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">ช่องทางที่มีประสิทธิภาพสูงสุด</p>
                                <div className="py-6 px-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <h4 className="text-xl font-black text-gray-900">
                                        {summary && summary.posSales > summary.onlineSales ? '🛒 POS TERMINAL' : '🌐 ONLINE STORE'}
                                    </h4>
                                    <p className="text-xs font-bold text-gray-400 mt-1">มียอดขายแซงหน้าในวันนี้</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Closing Modal */}
            {isClosingModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[40px] w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
                        <div className="p-8 space-y-6">
                            <div className="flex justify-between items-center">
                                <h3 className="text-2xl font-black text-gray-900">ปิดยอดประจำวัน</h3>
                                <button onClick={() => setIsClosingModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                            </div>

                            <div className="space-y-4">
                                <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100 space-y-3">
                                    <div className="flex justify-between text-xs font-bold text-gray-400">
                                        <span>เงินสดในระบบ (System)</span>
                                        <span>฿{summary?.cashTotal.toLocaleString()}</span>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">เงินสดที่นับได้จริง (Actual)</label>
                                        <input 
                                            type="number"
                                            value={actualCash}
                                            onChange={(e) => setActualCash(e.target.value)}
                                            placeholder="กรอกจำนวนเงินสด..."
                                            className="w-full text-2xl font-black text-primary-600 bg-white border-2 border-gray-100 rounded-2xl px-4 py-3 focus:border-primary-500 focus:ring-0 transition-all"
                                            autoFocus
                                        />
                                    </div>
                                </div>

                                {actualCash && (
                                    <div className={`p-4 rounded-2xl flex items-center justify-between ${Number(actualCash) - (summary?.cashTotal || 0) === 0 ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'}`}>
                                        <div className="flex items-center gap-2">
                                            {Number(actualCash) - (summary?.cashTotal || 0) === 0 ? <CheckCircleIcon className="w-5 h-5" /> : <ExclamationTriangleIcon className="w-5 h-5" />}
                                            <span className="text-xs font-bold">ส่วนต่าง (Difference)</span>
                                        </div>
                                        <span className="font-black text-sm">฿{(Number(actualCash) - (summary?.cashTotal || 0)).toLocaleString()}</span>
                                    </div>
                                )}

                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">หมายเหตุ (Optional)</label>
                                    <textarea 
                                        value={closingNote}
                                        onChange={(e) => setClosingNote(e.target.value)}
                                        placeholder="ระบุหมายเหตุกรณีเงินขาด/เกิน..."
                                        className="w-full text-xs font-bold text-gray-700 bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 focus:bg-white focus:border-primary-500 transition-all h-20 resize-none"
                                    ></textarea>
                                </div>
                            </div>

                            <button 
                                onClick={handleCloseDay}
                                disabled={isSubmitting || !actualCash}
                                className="w-full bg-primary-600 text-white py-4 rounded-3xl font-black text-lg hover:bg-primary-700 transition-all shadow-xl shadow-primary-100 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? 'กำลังบันทึก...' : 'บันทึกปิดยอด'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function Card({ label, value, sub, icon, color }: { label: string, value: string, sub: string, icon: React.ReactNode, color: 'primary' | 'green' | 'blue' | 'purple' }) {
    const colorMap = {
        primary: 'bg-primary-50 text-primary-600 border-primary-100',
        green: 'bg-green-50 text-green-600 border-green-100',
        blue: 'bg-blue-50 text-blue-600 border-blue-100',
        purple: 'bg-purple-50 text-purple-600 border-purple-100',
    };

    return (
        <div className="bg-white rounded-[32px] p-6 shadow-xl shadow-gray-100 border border-gray-100 flex flex-col justify-between hover:scale-[1.02] transition-all cursor-default">
            <div className="flex justify-between items-start mb-6">
                <div className={`p-3 rounded-2xl ${colorMap[color]} shadow-sm`}>
                    {icon}
                </div>
            </div>
            <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{label}</p>
                <h2 className="text-2xl font-black text-gray-900 leading-none">{value}</h2>
                <p className="text-xs font-bold text-gray-500 mt-2 flex items-center gap-1 opacity-70">
                    {sub}
                </p>
            </div>
        </div>
    );
}
