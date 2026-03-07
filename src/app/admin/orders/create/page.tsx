'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { MagnifyingGlassIcon, PlusIcon, MinusIcon, ShoppingBagIcon, TrashIcon } from '@heroicons/react/24/outline';
import ConfirmDialog from '@/components/ConfirmDialog';

interface Product {
    id: number;
    name: string;
    sku: string;
    description: string | null;
    base_price: number;
    sale_type: string;
    image: string | null;
    category_id: number;
    category: { name: string; emoji: string | null };
}

interface Category {
    id: number;
    name: string;
    emoji: string | null;
}

interface Customer {
    id: number;
    name: string;
    username: string;
}

interface DeliverySlot {
    id: number;
    name: string;
}

interface CartItem extends Product {
    qty: number;
}

export default function AdminCreateOrderPage() {
    const router = useRouter();
    const { data: session } = useSession();

    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [slots, setSlots] = useState<DeliverySlot[]>([]);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<number | ''>('');
    const [selectedSlot, setSelectedSlot] = useState<number | ''>('');
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorDialog, setErrorDialog] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'TRANSFER'>('CASH');
    const [receivedAmount, setReceivedAmount] = useState<string>('');
    const [autoPrint, setAutoPrint] = useState(true);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const filteredProducts = products.filter(p => {
        const matchesCat = selectedCategory ? p.category_id === selectedCategory : true;
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesCat && matchesSearch;
    });

    const addToCart = (product: Product) => {
        setCart(prev => {
            const existing = prev.find(i => i.id === product.id);
            if (existing) {
                return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
            }
            return [...prev, { ...product, qty: 1 }];
        });
    };

    const updateQty = (id: number, delta: number) => {
        setCart(prev => prev.map(i => {
            if (i.id === id) {
                const newQty = Math.max(0, i.qty + delta);
                return { ...i, qty: newQty };
            }
            return i;
        }).filter(i => i.qty > 0));
    };

    const cartTotal = cart.reduce((sum, item) => sum + (item.base_price * item.qty), 0);
    const deliveryFee = cartTotal >= 500 ? 0 : 50;
    const buffer = Math.ceil(cartTotal * 0.15);
    const finalTotal = cartTotal + deliveryFee + buffer;

    const handleSubmit = useCallback(async () => {
        if (!selectedCustomer) {
            setErrorMessage('กรุณาเลือกลูกค้า');
            setErrorDialog(true);
            return;
        }

        if (cart.length === 0) {
            setErrorMessage('กรุณาเลือกสินค้าอย่างน้อย 1 รายการ');
            setErrorDialog(true);
            return;
        }

        // Open Payment Modal instead of direct submit
        setReceivedAmount(finalTotal.toString());
        setIsPaymentModalOpen(true);
    }, [selectedCustomer, cart, finalTotal]);

    useEffect(() => {
        // Fetch all needed data
        Promise.all([
            fetch('/api/admin/products').then(res => res.json()),
            fetch('/api/admin/categories').then(res => res.json()),
            fetch('/api/admin/customers').then(res => res.json()),
            fetch('/api/delivery-slots').then(res => res.json())
        ]).then(([prods, cats, custs, delSlots]) => {
            setProducts(prods);
            setCategories(cats);
            setCustomers(custs);
            setSlots(delSlots);
            if (delSlots.length > 0) setSelectedSlot(delSlots[0].id);
            // Autofocus on mount
            setTimeout(() => searchInputRef.current?.focus(), 100);
        });

        // POS Keyboard Shortcuts
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'F10') {
                e.preventDefault();
                handleSubmit();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleSubmit]);

    const confirmOrder = async () => {
        setIsSubmitting(true);
        try {
            const res = await fetch('/api/admin/orders/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: Number(selectedCustomer),
                    items: cart.map(item => ({ productId: item.id, qty: item.qty })),
                    deliverySlotId: selectedSlot ? Number(selectedSlot) : null,
                    note,
                    paymentMethod,
                    paymentReceived: paymentMethod === 'CASH' ? Number(receivedAmount) : finalTotal
                })
            });

            const data = await res.json();
            if (res.ok) {
                if (autoPrint) {
                    window.open(`/admin/orders/${data.orderId}/print`, '_blank');
                }
                router.push(`/admin/orders`);
            } else {
                setErrorMessage(data.error || 'เกิดข้อผิดพลาดในการสร้างออเดอร์');
                setErrorDialog(true);
            }
        } catch (error) {
            setErrorMessage('Network error');
            setErrorDialog(true);
        } finally {
            setIsSubmitting(false);
            setIsPaymentModalOpen(false);
        }
    };

    const selectGuest = () => {
        // Find user with name "ลูกค้าทั่วไป" or similar, or just first one if none
        const guest = customers.find(c => c.name.includes('ทั่วไป') || c.username === 'guest');
        if (guest) setSelectedCustomer(guest.id);
    };

    return (
        <div className="flex flex-col lg:flex-row h-[calc(100vh-80px)] overflow-hidden gap-4">

            {/* Left: Product Selection */}
            <div className="flex-1 flex flex-col bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Search & Filter Header */}
                <div className="p-4 border-b border-gray-200 space-y-3">
                    <div className="flex justify-between items-center">
                        <h2 className="text-lg font-bold text-gray-900 font-prompt">🛒 เลือกสินค้า</h2>
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-green-100 text-green-700 text-[10px] font-black rounded-full animate-pulse uppercase">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                            POS Mode Active
                        </span>
                    </div>
                    <div className="relative">
                        <input
                            ref={searchInputRef}
                            type="text"
                            placeholder="พิมพ์ชื่อสินค้า หรือ ยิงบาร์โค้ด (SKU)..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && searchTerm.trim()) {
                                    // POS Mode: Try exact SKU match
                                    const exactMatch = products.find(p => p.sku === searchTerm.trim());
                                    if (exactMatch) {
                                        addToCart(exactMatch);
                                        setSearchTerm('');
                                        return;
                                    }
                                    
                                    // If only one product matches in search, add it
                                    if (filteredProducts.length === 1) {
                                        addToCart(filteredProducts[0]);
                                        setSearchTerm('');
                                    }
                                }
                            }}
                            className="w-full pl-10 pr-4 py-3 border-2 border-primary-100 rounded-xl text-sm focus:ring-4 focus:ring-primary-100 focus:border-primary-500 transition-all font-prompt"
                        />
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <MagnifyingGlassIcon className="h-5 w-5 text-primary-400" />
                        </div>
                    </div>
                    {/* Categories */}
                    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                        <button
                            onClick={() => setSelectedCategory(null)}
                            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${selectedCategory === null ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                        >
                            ทั้งหมด
                        </button>
                        {categories.map(c => (
                            <button
                                key={c.id}
                                onClick={() => setSelectedCategory(c.id)}
                                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${selectedCategory === c.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                            >
                                {c.emoji} {c.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Product Grid */}
                <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {filteredProducts.map(product => (
                            <button
                                key={product.id}
                                onClick={() => addToCart(product)}
                                className="bg-white p-3 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all text-left flex flex-col h-full"
                            >
                                {/* Image placeholder if none */}
                                <div className="aspect-square bg-gray-100 rounded-lg w-full mb-3 flex items-center justify-center overflow-hidden text-3xl">
                                    {product.image ? (
                                        product.image.includes('/') || product.image.startsWith('http') ? (
                                            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span>{product.image}</span>
                                        )
                                    ) : (
                                        <ShoppingBagIcon className="w-8 h-8 text-gray-300" />
                                    )}
                                </div>
                                <h3 className="text-sm font-bold text-gray-900 leading-tight flex-1">{product.name}</h3>
                                <div className="mt-2 flex items-end justify-between">
                                    <span className="text-blue-600 font-bold text-sm">฿{product.base_price}</span>
                                    <span className="text-xs text-gray-500">/{product.sale_type === 'per_weight' ? 'กก.' : 'แพ็ค'}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                    {filteredProducts.length === 0 && (
                        <div className="text-center py-12 text-gray-400 text-sm">ไม่พบสินค้า</div>
                    )}
                </div>
            </div>

            {/* Right: Cart & Checkout */}
            <div className="w-full lg:w-[400px] flex flex-col bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex-shrink-0">
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                    <h2 className="text-lg font-bold text-gray-900 font-prompt">📋 สรุปรายการสั่งซื้อ</h2>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                    {/* Customer Select */}
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-bold text-gray-700">👤 เลือกลูกค้า <span className="text-red-500">*</span></label>
                            <button 
                                onClick={selectGuest}
                                className="text-[10px] bg-primary-100 text-primary-700 px-2 py-1 rounded hover:bg-primary-200 font-bold"
                            >
                                👤 ลูกค้าทั่วไป
                            </button>
                        </div>
                        <select
                            value={selectedCustomer}
                            onChange={(e) => setSelectedCustomer(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                            <option value="">-- เลือกลูกค้าในระบบ --</option>
                            {customers.map(c => (
                                <option key={c.id} value={c.id}>{c.name} ({c.username})</option>
                            ))}
                        </select>
                    </div>

                    {/* Cart Items */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="block text-sm font-bold text-gray-700">รายการสินค้า</label>
                            {cart.length > 0 && <button onClick={() => setCart([])} className="text-xs text-red-600 hover:underline">ล้างตะกร้า</button>}
                        </div>
                        {cart.length === 0 ? (
                            <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-6 text-center text-sm text-gray-400">
                                ตะกร้าว่างเปล่า
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {cart.map(item => (
                                    <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-gray-900 truncate">{item.name}</p>
                                            <p className="text-gray-500 text-xs">฿{item.base_price} × {item.qty}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center bg-gray-100 rounded-lg">
                                                <button onClick={() => updateQty(item.id, -1)} className="p-1.5 hover:bg-gray-200 rounded-l-lg transition-colors"><MinusIcon className="w-4 h-4 text-gray-600" /></button>
                                                <span className="w-6 text-center font-bold text-gray-900 text-xs">{item.qty}</span>
                                                <button onClick={() => updateQty(item.id, 1)} className="p-1.5 hover:bg-gray-200 rounded-r-lg transition-colors"><PlusIcon className="w-4 h-4 text-gray-600" /></button>
                                            </div>
                                            <div className="w-12 text-right font-bold text-gray-900">
                                                ฿{(item.base_price * item.qty)}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Delivery Slot */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">🕐 รอบจัดส่ง</label>
                        <select
                            value={selectedSlot}
                            onChange={(e) => setSelectedSlot(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                            <option value="">-- ไม่ระบุรอบ --</option>
                            {slots.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Note */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">📝 หมายเหตุ (ถ้ามี)</label>
                        <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="เช่น จัดส่งด่วน, ฝากไว้ที่ป้อมยาม..."
                            rows={2}
                            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                        ></textarea>
                    </div>
                </div>

                {/* Footer Totals & Checkout */}
                <div className="p-4 border-t border-gray-200 bg-gray-50">
                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                        <div className="flex justify-between">
                            <span>ราคารวมสินค้า</span>
                            <span className="font-medium text-gray-900">฿{cartTotal}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>ค่าจัดส่ง</span>
                            <span className={deliveryFee === 0 ? 'text-green-600 font-bold' : 'font-medium text-gray-900'}>
                                {deliveryFee === 0 ? 'ฟรี' : `฿${deliveryFee}`}
                            </span>
                        </div>
                        <div className="flex justify-between pb-2 border-b border-gray-200">
                            <span>ยอดเผื่อน้ำหนักเกิน</span>
                            <span className="font-medium text-gray-900">+฿{buffer}</span>
                        </div>
                        <div className="flex justify-between text-base font-bold text-gray-900 pt-1">
                            <span>ยอดประมาณการรวม</span>
                            <span className="text-blue-600 text-lg">฿{finalTotal}</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                        <input 
                            type="checkbox" 
                            id="autoprint" 
                            checked={autoPrint} 
                            onChange={(e) => setAutoPrint(e.target.checked)}
                            className="w-4 h-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                        />
                        <label htmlFor="autoprint" className="text-xs text-gray-600 cursor-pointer italic">พิมพ์ใบเสร็จอัตโนมัติหลังสร้างออเดอร์</label>
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={isSubmitting || cart.length === 0}
                        className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors ${isSubmitting || cart.length === 0
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-green-600 text-white hover:bg-green-700 shadow-lg'
                            }`}
                    >
                        {isSubmitting ? (
                            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        ) : '💰 ชำระเงิน (F10)'}
                    </button>
                </div>
            </div>

            <ConfirmDialog
                open={errorDialog}
                onCancel={() => setErrorDialog(false)}
                onConfirm={() => setErrorDialog(false)}
                title="ข้อมูลไม่ครบถ้วน"
                message={errorMessage}
                variant="danger"
                showCancel={false}
            />

            {/* POS Payment Modal */}
            <ConfirmDialog
                open={isPaymentModalOpen}
                onCancel={() => setIsPaymentModalOpen(false)}
                onConfirm={confirmOrder}
                title="💰 ยืนยันการชำระเงิน"
                message={
                    <div className="space-y-4 pt-2">
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPaymentMethod('CASH')}
                                className={`flex-1 py-3 px-4 rounded-xl border-2 font-bold transition-all ${paymentMethod === 'CASH' ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-400'}`}
                            >
                                💵 เงินสด
                            </button>
                            <button
                                onClick={() => setPaymentMethod('TRANSFER')}
                                className={`flex-1 py-3 px-4 rounded-xl border-2 font-bold transition-all ${paymentMethod === 'TRANSFER' ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-400'}`}
                            >
                                📱 โอนจ่าย
                            </button>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600 font-medium">ยอดรวมสุทธิ:</span>
                                <span className="text-2xl font-bold text-gray-900">฿{finalTotal.toLocaleString()}</span>
                            </div>

                            {paymentMethod === 'CASH' && (
                                <>
                                    <div className="space-y-1">
                                        <label className="text-xs text-gray-400 font-bold">รับเงินมา:</label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                autoFocus
                                                value={receivedAmount}
                                                onChange={(e) => setReceivedAmount(e.target.value)}
                                                className="w-full text-3xl font-bold text-right py-2 px-4 border-2 border-gray-200 rounded-lg focus:border-primary-500 focus:ring-0"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                                        <span className="text-gray-600 font-bold">เงินทอน:</span>
                                        <span className={`text-3xl font-black ${Number(receivedAmount) - finalTotal < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                            ฿{(Math.max(0, Number(receivedAmount) - finalTotal)).toLocaleString()}
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                }
                confirmText="ยืนยันและปิดการขาย"
                cancelText="ย้อนกลับ"
            />
        </div>
    );
}
