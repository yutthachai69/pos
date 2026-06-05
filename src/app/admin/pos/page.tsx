'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
    MagnifyingGlassIcon, 
    ShoppingBagIcon, 
    TrashIcon,
    PlusIcon,
    MinusIcon,
    UserIcon,
    PrinterIcon,
    BanknotesIcon,
    CreditCardIcon,
    Cog6ToothIcon
} from '@heroicons/react/24/outline';
import ConfirmDialog from '@/components/ConfirmDialog';
import { generatePromptPayPayload, getQrImageUrl } from '@/lib/promptpay';

interface Product {
    id: number;
    name: string;
    sku: string;
    base_price: number;
    image: string | null;
    category_id: number;
    sale_type: string;
}

interface Category {
    id: number;
    name: string;
    emoji: string;
}

interface Customer {
    id: number;
    name: string;
    username: string;
}

interface CartItem extends Product {
    qty: number;
}

export default function POSPage() {
    const router = useRouter();
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorDialog, setErrorDialog] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'TRANSFER'>('CASH');
    const [receivedAmount, setReceivedAmount] = useState<string>('');
    const [autoPrint, setAutoPrint] = useState(true);
    const [storePromptPayId, setStorePromptPayId] = useState('0828310466'); // Updated to user's PromptPay ID
    const [storeName, setStoreName] = useState('Fresh Food Store'); // New Store Name state
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [numpadBuffer, setNumpadBuffer] = useState<string>('');
    const [confirmedQty, setConfirmedQty] = useState<number>(1);
    const [isQtyLocked, setIsQtyLocked] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const syncChannel = useRef<BroadcastChannel | null>(null);
    const lastScanRef = useRef<{ sku: string; time: number }>({ sku: '', time: 0 });

    // Derived values moved to top for hook availability
    const cartTotal = Math.round(cart.reduce((sum, item) => sum + (item.base_price * item.qty), 0) * 100) / 100;
    const finalTotal = cartTotal;
    const hasPerWeightItems = cart.some(i => i.sale_type === 'per_weight');

    const stateRef = useRef({ cart, finalTotal, storeName, storePromptPayId, isPaymentModalOpen, paymentMethod });
    
    // Update ref whenever state changes
    useEffect(() => {
        stateRef.current = { cart, finalTotal, storeName, storePromptPayId, isPaymentModalOpen, paymentMethod };
    }, [cart, finalTotal, storeName, storePromptPayId, isPaymentModalOpen, paymentMethod]);
    // Initialize Broadcast Channel
    useEffect(() => {
        const channel = new BroadcastChannel('pos-sync');
        syncChannel.current = channel;

        channel.onmessage = (event) => {
            if (event.data.type === 'REQUEST_POS_STATE') {
                channel.postMessage({ type: 'POS_STATE', payload: stateRef.current });
            }
        };

        return () => channel.close();
    }, []);

    // Initial Fetch
    useEffect(() => {
        Promise.all([
            fetch('/api/admin/products').then(res => res.json()),
            fetch('/api/admin/categories').then(res => res.json()),
            fetch('/api/admin/customers').then(res => res.json()),
        ]).then(([prods, cats, custs]) => {
            setProducts(prods);
            setCategories(cats);
            setCustomers(custs);
            
            // Set guest as default (Search for 'guest' username or 'ลูกค้าทั่วไป')
            const guest = custs.find((c: Customer) => c.username === 'guest' || c.name.includes('ทั่วไป'));
            if (guest) setSelectedCustomer(guest.id.toString());
            
            setTimeout(() => searchInputRef.current?.focus(), 100);
        });
    }, []);

    const addToCart = useCallback((product: Product, qty: number = 0) => {
        let finalQty = qty > 0 ? qty : confirmedQty;
        
        // If it's a weight-based product and no specific qty was set (still 1), 
        // we might want a way to highlight that it needs weight.
        // For now, we allow the decimal input to happen before or after.
        
        setCart(prev => {
            const existing = prev.find(i => i.id === product.id);
            if (existing) {
                return prev.map(i => i.id === product.id ? { ...i, qty: Number((i.qty + finalQty).toFixed(3)) } : i);
            }
            return [...prev, { ...product, qty: Number(finalQty.toFixed(3)) }];
        });
        
        // Reset confirmedQty after adding (unless it was explicitly passed via handleScan)
        if (qty === 0 && !isQtyLocked) {
            setConfirmedQty(1);
            setNumpadBuffer('');
        }
    }, [confirmedQty, isQtyLocked]);

    const updateQty = (id: number, delta: number) => {
        setCart(prev => prev.map(i => {
            if (i.id === id) {
                const newQty = Math.max(0, Number((i.qty + delta).toFixed(3)));
                return { ...i, qty: newQty };
            }
            return i;
        }).filter(i => i.qty > 0));
    };

    const setExactQty = (id: number, qty: number) => {
        setCart(prev => prev.map(i => {
            if (i.id === id) {
                return { ...i, qty: Math.max(0, Number(qty.toFixed(3))) };
            }
            return i;
        }).filter(i => i.qty > 0));
    };

    const removeFromCart = (id: number) => {
        setCart(prev => prev.filter(i => i.id !== id));
    };

    // Broadcast cart and payment state changes
    useEffect(() => {
        syncChannel.current?.postMessage({
            type: 'POS_STATE',
            payload: {
                cart,
                finalTotal,
                storeName,
                storePromptPayId,
                isPaymentModalOpen,
                paymentMethod
            }
        });
    }, [cart, finalTotal, storeName, storePromptPayId, isPaymentModalOpen, paymentMethod]);

    const filteredProducts = products.filter(p => {
        const matchesCat = selectedCategory ? p.category_id === selectedCategory : true;
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.sku.toLowerCase() === searchTerm.toLowerCase();
        return matchesCat && matchesSearch;
    });

    const handleScan = (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm) return;

        let qty = 0; // Use 0 as default to allow addToCart to use confirmedQty
        let sku = searchTerm;

        // BATCH QUANTITY SUPPORT (e.g., 5*885... or 1.25*885...)
        if (searchTerm.includes('*')) {
            const parts = searchTerm.split('*');
            if (parts.length === 2 && !isNaN(Number(parts[0])) && parts[0] !== '') {
                qty = Math.max(0.001, Number(parts[0]));
                sku = parts[1];
            }
        }

        // DUPLICATE SCAN PREVENTION (Debounce 500ms for same SKU)
        const now = Date.now();
        if (lastScanRef.current.sku === sku && now - lastScanRef.current.time < 500) {
            console.log('Duplicate scan ignored:', sku);
            return;
        }
        lastScanRef.current = { sku, time: now };
        
        const exactMatch = products.find(p => p.sku.toLowerCase() === sku.toLowerCase());
        if (exactMatch) {
            addToCart(exactMatch, qty);
            setSearchTerm('');
        } else if (filteredProducts.length === 1) {
            addToCart(filteredProducts[0], qty);
            setSearchTerm('');
        }
    };

    const handlePay = () => {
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
        setReceivedAmount(finalTotal.toString());
        setIsPaymentModalOpen(true);
    };

    const confirmOrder = async () => {
        // Validate CASH payment amount before submitting
        if (paymentMethod === 'CASH') {
            const received = Number(receivedAmount);
            if (!received || received < finalTotal) {
                setErrorMessage(`รับเงินสดไม่ครบ (ต้องรับอย่างน้อย ฿${finalTotal.toLocaleString()})`);
                setErrorDialog(true);
                return;
            }
        }

        setIsSubmitting(true);
        try {
            const res = await fetch('/api/admin/orders/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: Number(selectedCustomer),
                    items: cart.map(item => ({ productId: item.id, qty: item.qty })),
                    paymentMethod,
                    // TRANSFER: payment_received stays null until manually confirmed in admin
                    paymentReceived: paymentMethod === 'CASH' ? Number(receivedAmount) : null,
                    isPos: true // Flag for API to know it's a direct POS sale
                })
            });

            const data = await res.json();
            if (res.ok) {
                if (autoPrint) {
                    window.open(`/admin/orders/${data.orderId}/print`, '_blank');
                }
                
                // RESET FOR NEXT CUSTOMER
                setCart([]);
                setSearchTerm('');
                setReceivedAmount('');
                setIsPaymentModalOpen(false);
                
                // Focus back to search instantly
                setTimeout(() => searchInputRef.current?.focus(), 100);
            } else {
                setErrorMessage(data.error || 'เกิดข้อผิดพลาด');
                setErrorDialog(true);
            }
        } catch (error) {
            setErrorMessage('Network error');
            setErrorDialog(true);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Global Key Listener for POS mode
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'F10') {
                e.preventDefault();
                handlePay();
            }
            if (e.key === 'F8') {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handlePay]);

    return (
        <div className="flex flex-col h-screen bg-gray-100 font-prompt overflow-hidden">
            {/* Top Bar for POS info */}
            <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-4">
                    <a href="/admin" className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors" title="กลับ Admin">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                        </svg>
                    </a>
                    <div className="h-6 w-px bg-gray-200"></div>
                    <img src="/POS.png" alt="Logo" className="h-10 w-auto object-contain" />
                    <h1 className="text-xl font-black text-primary-600 flex items-center gap-2">
                        <ShoppingBagIcon className="w-7 h-7" />
                        FRESH POS TERMINAL
                    </h1>
                    <div className="h-6 w-px bg-gray-200"></div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        ระบบออนไลน์พร้อมใช้งาน
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-right">
                        <p className="text-xs text-gray-400 font-bold uppercase">Cashier</p>
                        <p className="text-sm font-bold text-gray-700">Admin User</p>
                    </div>
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <UserIcon className="w-6 h-6 text-gray-500" />
                    </div>
                    <button 
                        onClick={() => setIsSettingsOpen(true)}
                        className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-primary-600 transition-colors"
                        title="Settings"
                    >
                        <Cog6ToothIcon className="w-6 h-6" />
                    </button>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden p-4 gap-4">
                {/* Left Side: Sidebar Categories */}
                <div className="w-48 flex flex-col gap-2 shrink-0 overflow-y-auto">
                    <button
                        onClick={() => setSelectedCategory(null)}
                        className={`w-full py-4 px-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all font-bold ${selectedCategory === null ? 'bg-primary-600 text-white shadow-lg' : 'bg-white text-gray-600 hover:bg-gray-50 shadow-sm border border-gray-100'}`}
                    >
                        <span className="text-2xl">📦</span>
                        <span className="text-xs">ทั้งหมด</span>
                    </button>
                    {categories.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`w-full py-4 px-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all font-bold ${selectedCategory === cat.id ? 'bg-primary-600 text-white shadow-lg' : 'bg-white text-gray-600 hover:bg-gray-50 shadow-sm border border-gray-100'}`}
                        >
                            <span className="text-2xl">{cat.emoji}</span>
                            <span className="text-xs">{cat.name}</span>
                        </button>
                    ))}
                </div>

                {/* Center: Product Grid & Search */}
                <div className="flex-1 flex flex-col gap-4 overflow-hidden">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 shrink-0">
                        <form onSubmit={handleScan} className="flex-1 relative">
                            <input
                                ref={searchInputRef}
                                type="text"
                                placeholder="ยิงบาร์โค้ด หรือ ค้นหาสินค้า (F8)..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full bg-gray-50 pl-12 pr-4 py-4 rounded-xl border-none focus:ring-4 focus:ring-primary-100 text-lg transition-all"
                            />
                            <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-400" />
                        </form>
                        
                        {/* Quantity Indicator for Touchscreen/Manual */}
                        <div className={`px-4 py-4 rounded-xl border-2 flex items-center gap-2 transition-all ${confirmedQty !== 1 || numpadBuffer !== '' ? 'border-primary-500 bg-primary-50' : 'border-gray-100 bg-gray-50'}`}>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Multiplier</span>
                            <span className="text-xl font-black text-primary-600">
                                {numpadBuffer || confirmedQty}{numpadBuffer !== '' ? '*' : confirmedQty > 1 ? '*' : ''}
                            </span>
                            {(confirmedQty !== 1 || numpadBuffer !== '') && (
                                <button onClick={() => { setConfirmedQty(1); setNumpadBuffer(''); }} className="ml-1 text-red-400 hover:text-red-600 transition-colors">
                                    <TrashIcon className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-4">
                             <select 
                                value={selectedCustomer}
                                onChange={(e) => setSelectedCustomer(e.target.value)}
                                className="bg-gray-50 border-none rounded-xl py-4 px-4 text-sm font-bold focus:ring-4 focus:ring-primary-100"
                             >
                                <option value="">เลือกลูกค้า...</option>
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                             </select>
                             <button 
                                onClick={() => {
                                    const guest = customers.find(c => c.name.includes('ทั่วไป') || c.id === 1);
                                    if (guest) setSelectedCustomer(guest.id.toString());
                                }}
                                className="bg-blue-100 text-blue-700 px-6 py-4 rounded-xl font-bold hover:bg-blue-200 transition-colors flex items-center gap-2"
                             >
                                <PlusIcon className="w-5 h-5" />
                                ลูกค้าทั่วไป
                             </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 content-start pb-20">
                        {filteredProducts.map(product => (
                            <button
                                key={product.id}
                                onClick={() => addToCart(product)}
                                className="group bg-white p-4 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:border-primary-300 transition-all flex flex-col text-left active:scale-[0.98]"
                            >
                                <div className="aspect-square bg-gray-50 rounded-2xl mb-4 flex items-center justify-center overflow-hidden text-5xl group-hover:bg-primary-50 transition-colors">
                                    {product.image && (product.image.includes('/') || product.image.startsWith('http')) ? (
                                        <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <span>{product.image || '🍱'}</span>
                                    )}
                                </div>
                                <h3 className="text-sm font-black text-gray-800 leading-tight mb-2 line-clamp-2 min-h-[2.5rem]">
                                    {product.name}
                                </h3>
                                <div className="mt-auto flex justify-between items-end">
                                    <div>
                                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{product.sku}</p>
                                        <p className="text-lg font-black text-primary-600">฿{product.base_price.toLocaleString()}</p>
                                    </div>
                                    <span className="bg-gray-50 text-gray-400 text-[10px] px-2 py-0.5 rounded-full font-bold">
                                        /{product.sale_type === 'per_weight' ? 'kg' : 'pcs'}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Right Side: Virtual Receipt */}
                <div className="w-[400px] flex flex-col bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden shrink-0">
                    <div className="bg-white p-6 border-b border-dashed border-gray-200 shrink-0">
                        <div className="flex justify-between items-center text-center w-full">
                            <span className="text-xs text-gray-400 font-bold tracking-[0.2em] uppercase w-full">รายการสินค้าในตะกร้า</span>
                        </div>
                    </div>

                    {/* Cart Items List - Ensure it can shrink and scroll */}
                    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 min-h-0 scrollbar-thin">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-gray-300 opacity-50 space-y-4">
                                <ShoppingBagIcon className="w-16 h-16" />
                                <p className="font-bold text-sm">ยังไม่มีรายการสินค้า</p>
                            </div>
                        ) : (
                            cart.map(item => (
                                <div key={item.id} className="group flex flex-col py-4 border-b border-gray-100 last:border-0 hover:bg-gray-50/50 transition-colors px-1">
                                    {/* Row 1: Name and Trash */}
                                    <div className="flex justify-between items-start mb-2">
                                        <p className="font-bold text-gray-900 text-sm leading-tight flex-1 pr-4">{item.name}</p>
                                        <button onClick={() => removeFromCart(item.id)} className="text-gray-300 hover:text-red-500 transition-colors p-1">
                                            <TrashIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                    
                                    {/* Row 2: Qty Controls and Total Item Price */}
                                    <div className="flex justify-between items-center bg-white rounded-2xl p-2 border border-gray-100 shadow-sm">
                                        <div className="flex items-center gap-1 bg-gray-50 rounded-xl p-1 border border-gray-200">
                                            <button onClick={() => updateQty(item.id, -1)} className="p-1.5 hover:bg-white hover:text-red-500 rounded-lg transition-all text-gray-400">
                                                <MinusIcon className="w-3.5 h-3.5" />
                                            </button>
                                            <input 
                                                type="number"
                                                value={item.qty}
                                                onChange={(e) => setExactQty(item.id, parseFloat(e.target.value) || 0)}
                                                className="w-16 text-center bg-transparent border-none p-0 text-xs font-black text-primary-600 focus:ring-0"
                                                step="0.001"
                                            />
                                            <button onClick={() => updateQty(item.id, 1)} className="p-1.5 hover:bg-white hover:text-primary-600 rounded-lg transition-all text-gray-400">
                                                <PlusIcon className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        
                                        <div className="text-right">
                                            <div className="flex flex-col items-end">
                                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter">
                                                    {item.qty}{item.sale_type === 'per_weight' ? 'kg' : 'pcs'} × ฿{item.base_price.toLocaleString()}
                                                </span>
                                                <span className={`text-sm font-black ${item.sale_type === 'per_weight' ? 'text-orange-500' : 'text-gray-900'}`}>
                                                    {item.sale_type === 'per_weight' ? '~' : ''}฿{(item.base_price * item.qty).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Receipt Footer & Payment */}
                    <div className="bg-gray-50 p-6 shrink-0 space-y-4 border-t border-gray-100">
                        {/* Compact Numeric Keypad Integration */}
                        <div className="border-b border-dashed border-gray-200 pb-4 mb-4">
                             <div className="flex justify-between items-center px-1 mb-2">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Quantity Keypad</span>
                                <div className="flex gap-2">
                                    <button onClick={() => setNumpadBuffer('')} className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-red-50 text-red-400 hover:bg-red-100">CLR</button>
                                    <button 
                                        onClick={() => setIsQtyLocked(!isQtyLocked)}
                                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full transition-all ${isQtyLocked ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-400'}`}
                                    >
                                        {isQtyLocked ? 'Lock' : 'Auto'}
                                    </button>
                                </div>
                             </div>
                             <div className="grid grid-cols-5 gap-1">
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(num => (
                                    <button key={num} onClick={() => setNumpadBuffer(p => p + num.toString())} className="py-2.5 bg-white border border-gray-100 rounded-lg font-black text-sm text-gray-700 hover:bg-gray-50">{num}</button>
                                ))}
                                <button 
                                    onClick={() => {
                                        if (!numpadBuffer.includes('.')) {
                                            setNumpadBuffer(p => p === '' ? '0.' : p + '.');
                                        }
                                    }}
                                    className="py-2.5 bg-white border border-gray-100 rounded-lg font-black text-sm text-gray-700 hover:bg-gray-50"
                                >.</button>
                                <button onClick={() => setNumpadBuffer(p => p.slice(0, -1))} className="py-2.5 bg-white border border-gray-100 rounded-lg font-black text-sm text-gray-700 hover:bg-gray-50">←</button>
                                <button 
                                    onClick={() => { if (numpadBuffer) { setConfirmedQty(Math.max(0.001, Number(numpadBuffer))); setNumpadBuffer(''); } }}
                                    className="col-span-3 py-2.5 bg-primary-600 text-white border border-primary-700 rounded-lg font-black text-sm hover:bg-primary-700 shadow-sm"
                                >
                                    CONFIRM QUANTITY (*)
                                </button>
                             </div>
                             {numpadBuffer && (
                                <div className="mt-2 text-center py-1 bg-primary-50 rounded-lg border border-primary-100">
                                    <span className="text-xs font-black text-primary-700">กำลังพิมพ์: {numpadBuffer}</span>
                                </div>
                             )}
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center pt-2 mb-2">
                                <div className="text-2xl font-black text-gray-900 tracking-tighter">
                                    TOTAL{hasPerWeightItems && <span className="text-sm text-orange-500 ml-1">~</span>}
                                </div>
                                <div className={`text-2xl font-black ${hasPerWeightItems ? 'text-orange-500' : 'text-primary-600'}`}>
                                    {hasPerWeightItems ? '~' : ''}฿{finalTotal.toLocaleString()}
                                </div>
                            </div>
                            {hasPerWeightItems && (
                                <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2">
                                    <span className="text-orange-500 text-xs">⚖️</span>
                                    <span className="text-[11px] text-orange-600 font-bold">มีสินค้าชั่งน้ำหนัก ราคาเป็นประมาณการ จะปรับน้ำหนักหลังขาย</span>
                                </div>
                            )}
                            <div className="flex justify-between text-sm opacity-60">
                                <span className="text-gray-500">รวมราคาสินค้า</span>
                                <span className="font-bold text-gray-700">฿{cartTotal.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">ภาษีมูลค่าเพิ่ม (0%)</span>
                                <span className="font-bold text-gray-700">฿0</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 py-3">
                             <input 
                                type="checkbox" 
                                id="autoprint" 
                                checked={autoPrint} 
                                onChange={(e) => setAutoPrint(e.target.checked)} 
                                className="w-5 h-5 text-primary-600 rounded-lg border-gray-300"
                             />
                             <label htmlFor="autoprint" className="text-sm font-bold text-gray-500 cursor-pointer flex items-center gap-2">
                                <PrinterIcon className="w-4 h-4" /> พิมพ์ใบเสร็จอัตโนมัติ
                             </label>
                        </div>

                        <button
                            onClick={handlePay}
                            disabled={isSubmitting || cart.length === 0}
                            className={`w-full py-5 rounded-2xl font-black text-xl shadow-2xl flex items-center justify-center gap-3 transition-all active:scale-95 ${isSubmitting || cart.length === 0 ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-primary-600 text-white hover:bg-primary-700 hover:shadow-primary-200 ring-4 ring-primary-50'}`}
                        >
                            {isSubmitting ? (
                                <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <>💰 ชำระเงิน (F10)</>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Error Message Dialog */}
            <ConfirmDialog
                open={errorDialog}
                onCancel={() => setErrorDialog(false)}
                onConfirm={() => setErrorDialog(false)}
                title="ข้อมูลไม่ครบถ้วน"
                message={errorMessage}
                variant="danger"
                showCancel={false}
            />

            {/* POS Payment Modal Integration - Split Desktop Layout */}
            <ConfirmDialog
                open={isPaymentModalOpen}
                onCancel={() => setIsPaymentModalOpen(false)}
                onConfirm={confirmOrder}
                title="💳 PAYMENT / ชำระเงิน"
                confirmText={isSubmitting ? 'กำลังบันทึก...' : paymentMethod === 'CASH' && Number(receivedAmount) < finalTotal ? `ยังขาดอยู่ ฿${(finalTotal - Number(receivedAmount)).toLocaleString()}` : 'ยืนยันรายการ'}
                disabled={isSubmitting || (paymentMethod === 'CASH' && Number(receivedAmount) < finalTotal)}
                className="max-w-4xl"
                message={
                    <div className="flex flex-col lg:flex-row gap-8 pt-4 min-h-[520px]">
                        {/* LEFT: PAYMENT CONTROL SECTION (White/Light) */}
                        <div className="flex-1 flex flex-col gap-6">
                            {/* Method Selector */}
                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={() => setPaymentMethod('CASH')}
                                    className={`flex items-center justify-center gap-3 py-5 px-4 rounded-2xl border-2 transition-all font-black text-lg ${paymentMethod === 'CASH' ? 'border-primary-600 bg-primary-50 text-primary-700 shadow-md transform scale-[1.02]' : 'border-gray-100 text-gray-400 opacity-60 hover:opacity-100 hover:border-gray-200'}`}
                                >
                                    <BanknotesIcon className="w-8 h-8" />
                                    <span>เงินสด (CASH)</span>
                                </button>
                                <button
                                    onClick={() => setPaymentMethod('TRANSFER')}
                                    className={`flex items-center justify-center gap-3 py-5 px-4 rounded-2xl border-2 transition-all font-black text-lg ${paymentMethod === 'TRANSFER' ? 'border-primary-600 bg-primary-50 text-primary-700 shadow-md transform scale-[1.02]' : 'border-gray-100 text-gray-400 opacity-60 hover:opacity-100 hover:border-gray-200'}`}
                                >
                                    <CreditCardIcon className="w-8 h-8" />
                                    <span>เงินโอน (TRANSFER)</span>
                                </button>
                            </div>

                            {/* Payment Method Content */}
                            <div className="flex-1 flex flex-col justify-center">
                                {paymentMethod === 'CASH' ? (
                                    <div className="space-y-6 animate-in slide-in-from-left-4 duration-500">
                                        <div className="bg-gray-50 border border-gray-100 p-8 rounded-[32px] shadow-inner">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] mb-3 text-center">RECEIVED AMOUNT / รับเงินสด</p>
                                            <div className="relative">
                                                <span className="absolute left-0 bottom-1 text-4xl font-black text-primary-400">฿</span>
                                                <input
                                                    type="number"
                                                    autoFocus
                                                    value={receivedAmount}
                                                    onChange={(e) => setReceivedAmount(e.target.value)}
                                                    className="w-full bg-transparent text-gray-900 text-7xl font-black text-center focus:outline-none border-b-4 border-gray-100 focus:border-primary-500 transition-all pb-2"
                                                    placeholder="0"
                                                />
                                            </div>
                                        </div>

                                        {/* Numeric Keypad for Payment */}
                                        <div className="grid grid-cols-4 gap-2">
                                            {/* Row 1 */}
                                            {[1, 2, 3].map(n => (
                                                <button key={n} onClick={() => setReceivedAmount(p => p === '0' || p === '' ? n.toString() : p + n)} className="py-5 bg-white border border-gray-100 rounded-2xl font-black text-2xl text-gray-700 hover:bg-gray-50 active:scale-95 shadow-sm transition-all">{n} </button>
                                            ))}
                                            <button onClick={() => setReceivedAmount(p => (Number(p || 0) + 100).toString())} className="py-5 bg-primary-50 border border-primary-100 rounded-2xl font-black text-lg text-primary-700 hover:bg-primary-100 active:scale-95 shadow-sm transition-all">+100</button>

                                            {/* Row 2 */}
                                            {[4, 5, 6].map(n => (
                                                <button key={n} onClick={() => setReceivedAmount(p => p === '0' || p === '' ? n.toString() : p + n)} className="py-5 bg-white border border-gray-100 rounded-2xl font-black text-2xl text-gray-700 hover:bg-gray-50 active:scale-95 shadow-sm transition-all">{n} </button>
                                            ))}
                                            <button onClick={() => setReceivedAmount(p => (Number(p || 0) + 500).toString())} className="py-5 bg-primary-50 border border-primary-100 rounded-2xl font-black text-lg text-primary-700 hover:bg-primary-100 active:scale-95 shadow-sm transition-all">+500</button>

                                            {/* Row 3 */}
                                            {[7, 8, 9].map(n => (
                                                <button key={n} onClick={() => setReceivedAmount(p => p === '0' || p === '' ? n.toString() : p + n)} className="py-5 bg-white border border-gray-100 rounded-2xl font-black text-2xl text-gray-700 hover:bg-gray-50 active:scale-95 shadow-sm transition-all">{n} </button>
                                            ))}
                                            <button onClick={() => setReceivedAmount(p => (Number(p || 0) + 1000).toString())} className="py-5 bg-primary-50 border border-primary-100 rounded-2xl font-black text-lg text-primary-700 hover:bg-primary-100 active:scale-95 shadow-sm transition-all">+1,000</button>

                                            {/* Row 4 */}
                                            <button onClick={() => setReceivedAmount(p => p === '0' || p === '' ? '0' : p + '0')} className="py-5 bg-white border border-gray-100 rounded-2xl font-black text-2xl text-gray-700 hover:bg-gray-50 active:scale-95 shadow-sm transition-all">0</button>
                                            <button onClick={() => setReceivedAmount(p => p.length > 1 ? p.slice(0, -1) : '0')} className="py-5 bg-gray-50 border border-gray-200 rounded-2xl font-black text-2xl text-gray-500 hover:bg-gray-100 active:scale-95 shadow-sm transition-all">← </button>
                                            <button onClick={() => setReceivedAmount('0')} className="py-5 bg-red-50 border border-red-100 rounded-2xl font-bold text-xs text-red-500 hover:bg-red-100 active:scale-95 shadow-sm transition-all uppercase tracking-widest">CLR </button>
                                            <button onClick={() => setReceivedAmount(finalTotal.toString())} className="py-5 bg-primary-600 border border-primary-700 rounded-2xl font-black text-[10px] text-white hover:bg-primary-700 active:scale-95 shadow-lg transition-all uppercase tracking-widest">EXACT </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center animate-in zoom-in-95 duration-500">
                                        <div className="receipt-card bg-white p-6 rounded-[2.5rem] shadow-2xl flex flex-col items-center gap-6 w-full max-w-[280px] relative border border-gray-100">
                                            <div className="flex flex-col items-center gap-1">
                                                <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center text-white text-xl font-bold shadow-lg transform -rotate-2">🛒</div>
                                                <p className="text-gray-900 font-black text-sm uppercase tracking-tight mt-1">{storeName}</p>
                                            </div>
                                            
                                            <div className="p-1.5 bg-gradient-to-br from-yellow-400 via-yellow-200 to-yellow-600 rounded-3xl shadow-lg">
                                                <div className="bg-white p-2 rounded-2xl shadow-inner w-[180px] h-[180px] flex items-center justify-center">
                                                    <img 
                                                        src={getQrImageUrl(generatePromptPayPayload(storePromptPayId, finalTotal), 300)} 
                                                        alt="QR" 
                                                        className="w-full h-full object-contain"
                                                    />
                                                </div>
                                            </div>

                                            <div className="text-center px-4 py-2 bg-gray-50 rounded-xl border border-gray-100">
                                                <p className="text-gray-900 font-black text-xs tracking-widest">{storePromptPayId}</p>
                                            </div>
                                        </div>
                                        <p className="mt-8 text-primary-600 font-bold uppercase tracking-[0.3em] text-xs animate-pulse">Scan with any banking app</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* RIGHT: SUMMARY CARD (Dark) */}
                        <div className="w-full lg:w-[340px] bg-[#0F172A] text-white p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col justify-between border border-white/5">
                            <div className="absolute -top-10 -right-10 w-48 h-48 bg-primary-500/10 rounded-full blur-[80px]"></div>
                            
                            <div className="relative z-10">
                                <div className="flex flex-col gap-1 mb-6">
                                    <span className="text-gray-500 font-black text-[10px] uppercase tracking-[0.3em]">PAYMENT SUMMARY</span>
                                    <div className="h-1 w-12 bg-primary-500 rounded-full"></div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex justify-between items-center text-gray-400 font-bold">
                                        <span className="text-xs uppercase tracking-widest">Subtotal</span>
                                        <span>฿{finalTotal.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-gray-400 font-bold">
                                        <span className="text-xs uppercase tracking-widest">Tax (0%)</span>
                                        <span>฿0.00</span>
                                    </div>
                                    <div className="flex justify-between items-center pt-4 border-t border-white/10">
                                        <span className="text-primary-400 font-black text-sm uppercase tracking-widest leading-none">Net Payable</span>
                                        <span className="text-4xl font-black text-white">฿{finalTotal.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="relative z-10 pt-8 border-t border-white/10 mt-6">
                                {paymentMethod === 'CASH' ? (
                                    <div className="flex flex-col gap-2">
                                        <span className="text-green-500 font-black text-[10px] uppercase tracking-[0.3em]">CHANGE DUE / เงินทอน</span>
                                        <div className="relative">
                                            <span className="text-6xl font-black text-green-400 drop-shadow-[0_0_15px_rgba(74,222,128,0.3)]">
                                                ฿{Math.max(0, Number(receivedAmount) - finalTotal).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="bg-primary-500/10 border border-primary-500/20 p-4 rounded-2xl text-center">
                                        <p className="text-primary-400 text-[10px] font-black uppercase tracking-[0.2em] leading-relaxed">System has pre-filled the total for the transfer.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                }
            />

            {/* POS Settings Modal */}
            <ConfirmDialog
                open={isSettingsOpen}
                onCancel={() => setIsSettingsOpen(false)}
                onConfirm={() => setIsSettingsOpen(false)}
                title="⚙️ ตั้งค่าระบบ POS"
                confirmText="เรียบร้อย"
                showCancel={false}
                message={
                    <div className="space-y-6 py-4">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">ชื่อร้านค้า (จะแสดงบนหน้าจอแสกน)</label>
                            <input 
                                type="text"
                                value={storeName}
                                onChange={(e) => setStoreName(e.target.value)}
                                className="w-full bg-gray-50 border-none rounded-xl py-3 px-4 font-bold text-lg focus:ring-4 focus:ring-primary-100"
                                placeholder="ชื่อร้านของคุณ..."
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">PromptPay ID (เบอร์โทร หรือ เลขประจำตัวผู้เสียภาษี)</label>
                            <input 
                                type="text"
                                value={storePromptPayId}
                                onChange={(e) => setStorePromptPayId(e.target.value)}
                                className="w-full bg-gray-50 border-none rounded-xl py-3 px-4 font-bold text-lg focus:ring-4 focus:ring-primary-100"
                                placeholder="08xxxxxxxx"
                            />
                            <p className="text-[10px] text-gray-400 mt-1 italic">* เลขนี้ใช้สำหรับรับเงินโอนจริง</p>
                        </div>

                        <div className="pt-4 border-t border-gray-100">
                            <button
                                onClick={() => window.open('/admin/pos/customer', 'CustomerFacingDisplay', 'width=1024,height=768')}
                                className="w-full bg-blue-600 text-white rounded-xl py-4 font-black flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
                            >
                                <PrinterIcon className="w-6 h-6" />
                                เปิดจอแสดงผลสำหรับลูกค้า (Customer Display)
                            </button>
                            <p className="text-[10px] text-center text-gray-400 mt-2">โปรดลากหน้าต่างที่เปิดใหม่ไปยังหน้าจอที่สองของลูกค้า</p>
                        </div>
                    </div>
                }
            />
        </div>
    );
}
