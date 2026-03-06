'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { MagnifyingGlassIcon, PlusIcon, MinusIcon, ShoppingBagIcon, TrashIcon } from '@heroicons/react/24/outline';
import ConfirmDialog from '@/components/ConfirmDialog';

interface Product {
    id: number;
    name: string;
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
        });
    }, []);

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

    const handleSubmit = async () => {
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

        setIsSubmitting(true);
        try {
            const res = await fetch('/api/admin/orders/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: Number(selectedCustomer),
                    items: cart.map(item => ({ productId: item.id, qty: item.qty })),
                    deliverySlotId: selectedSlot ? Number(selectedSlot) : null,
                    note
                })
            });

            const data = await res.json();
            if (res.ok) {
                router.push(`/admin/orders`); // redirects to order history
            } else {
                setErrorMessage(data.error || 'เกิดข้อผิดพลาดในการสร้างออเดอร์');
                setErrorDialog(true);
            }
        } catch (error) {
            setErrorMessage('Network error');
            setErrorDialog(true);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row h-[calc(100vh-80px)] overflow-hidden gap-4">

            {/* Left: Product Selection */}
            <div className="flex-1 flex flex-col bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Search & Filter Header */}
                <div className="p-4 border-b border-gray-200 space-y-3">
                    <h2 className="text-lg font-bold text-gray-900 font-prompt">🛒 เลือกสินค้า</h2>
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="ค้นหาสินค้า..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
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
                                <div className="aspect-square bg-gray-100 rounded-lg w-full mb-3 flex items-center justify-center overflow-hidden">
                                    {product.image ? (
                                        <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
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
                        <label className="block text-sm font-bold text-gray-700 mb-1">👤 เลือกลูกค้า <span className="text-red-500">*</span></label>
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
                        ) : '➕ สร้างออเดอร์ให้ลูกค้า'}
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
        </div>
    );
}
