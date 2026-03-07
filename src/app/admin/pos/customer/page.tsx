'use client';

import { useEffect, useState } from 'react';
import { generatePromptPayPayload, getQrImageUrl } from '@/lib/promptpay';

interface CartItem {
    id: number;
    name: string;
    qty: number;
    base_price: number;
    image: string | null;
}

interface PosState {
    cart: CartItem[];
    finalTotal: number;
    storeName: string;
    storePromptPayId: string;
    isPaymentModalOpen: boolean;
    paymentMethod: 'CASH' | 'TRANSFER';
}

export default function CustomerDisplayPage() {
    const [state, setState] = useState<PosState | null>(null);

    useEffect(() => {
        const channel = new BroadcastChannel('pos-sync');
        channel.onmessage = (event) => {
            if (event.data.type === 'POS_STATE') {
                setState(event.data.payload);
            }
        };
        
        // Initial request for state (if POS is already open)
        channel.postMessage({ type: 'REQUEST_POS_STATE' });

        return () => channel.close();
    }, []);

    if (!state || state.cart.length === 0) {
        return (
            <div className="min-h-screen bg-[#0F172A] flex flex-col items-center justify-center text-white p-8 overflow-hidden relative">
                {/* Decorative Background */}
                <div className="absolute top-1/4 -right-20 w-96 h-96 bg-primary-500/10 rounded-full blur-[120px]"></div>
                <div className="absolute bottom-1/4 -left-20 w-80 h-80 bg-blue-500/10 rounded-full blur-[100px]"></div>

                <div className="relative z-10 flex flex-col items-center">
                    <div className="w-32 h-32 bg-primary-600 rounded-[2.5rem] flex items-center justify-center text-6xl shadow-2xl mb-8 animate-bounce transform -rotate-3">
                        🛒
                    </div>
                    <h1 className="text-6xl font-black mb-4 uppercase tracking-tighter text-white">ยินดีต้อนรับ</h1>
                    <p className="text-primary-400 text-2xl font-black uppercase tracking-[0.4em] mb-12">Fresh Food Store</p>
                    
                    <div className="bg-white/5 border border-white/10 rounded-2xl px-8 py-4 backdrop-blur-md">
                        <p className="text-gray-400 font-bold uppercase tracking-widest text-sm italic animate-pulse">Waiting for your order...</p>
                    </div>
                </div>

                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-gray-600 text-[10px] font-bold uppercase tracking-[0.5em]">
                    Digital Customer Display System v1.0
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row overflow-hidden">
            {/* LEFT: CART SUMMARY */}
            <div className="flex-1 p-8 flex flex-col min-h-0 bg-white shadow-xl relative z-10">
                <div className="flex justify-between items-end mb-8">
                    <div>
                        <h2 className="text-4xl font-black text-gray-900 uppercase tracking-tighter">Your Basket</h2>
                        <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">รายการสินค้าของคุณ</p>
                    </div>
                    <div className="text-right">
                        <span className="text-primary-600 font-black text-4xl">{state.cart.length}</span>
                        <span className="text-gray-400 font-bold text-sm uppercase ml-2 tracking-widest">Items</span>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 pr-4 custom-scrollbar">
                    {state.cart.map((item, idx) => (
                        <div key={item.id} className="flex items-center gap-6 p-6 bg-gray-50 rounded-[2rem] border border-gray-100 animate-in slide-in-from-right-4 transition-all" style={{ animationDelay: `${idx * 50}ms` }}>
                            {item.image ? (
                                <img src={item.image} className="w-20 h-20 rounded-2xl object-cover shadow-md" alt={item.name} />
                            ) : (
                                <div className="w-20 h-20 bg-gray-200 rounded-2xl flex items-center justify-center text-3xl">🥦</div>
                            )}
                            <div className="flex-1">
                                <h3 className="text-xl font-black text-gray-900 leading-tight mb-1">{item.name}</h3>
                                <p className="text-gray-400 font-bold text-sm uppercase tracking-widest">Qty: {item.qty}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-2xl font-black text-gray-900">฿{(item.base_price * item.qty).toLocaleString()}</p>
                                <p className="text-gray-400 font-bold text-xs">฿{item.base_price.toLocaleString()} / unit</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* RIGHT: TOTAL & PAYMENT */}
            <div className={`w-full lg:w-[480px] p-12 transition-all duration-700 ${state.isPaymentModalOpen ? 'bg-primary-600' : 'bg-[#0F172A]'} text-white flex flex-col justify-between relative overflow-hidden shadow-2xl`}>
                {/* Background Glow */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-[100px]"></div>
                
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-10">
                        <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl">🛒</div>
                        <p className="font-black uppercase tracking-[0.2em] text-sm opacity-80">{state.storeName}</p>
                    </div>

                    {!state.isPaymentModalOpen ? (
                        <div className="space-y-12 animate-in fade-in duration-500">
                            <div>
                                <p className="text-primary-400 font-black text-sm uppercase tracking-[0.4em] mb-4">Current Total</p>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-2xl font-black text-white/50">฿</span>
                                    <h1 className="text-8xl font-black text-white tracking-tighter">{state.finalTotal.toLocaleString()}</h1>
                                </div>
                            </div>
                            <div className="bg-white/5 border border-white/10 p-6 rounded-3xl backdrop-blur-sm">
                                <p className="text-xs font-bold uppercase tracking-widest text-primary-400 mb-2">Notice</p>
                                <p className="text-sm leading-relaxed opacity-70">Please check your items on the left before proceeding to payment.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-8 animate-in zoom-in-95 duration-500">
                            <div className="text-center">
                                <p className="text-white/80 font-black text-sm uppercase tracking-[0.3em] mb-2">Please Pay</p>
                                <h1 className="text-7xl font-black text-white tracking-tighter">฿{state.finalTotal.toLocaleString()}</h1>
                            </div>

                            {state.paymentMethod === 'TRANSFER' ? (
                                <div className="bg-white p-8 rounded-[3rem] shadow-2xl flex flex-col items-center gap-6 relative group transform hover:scale-[1.02] transition-all">
                                    <div className="absolute -top-4 bg-yellow-400 text-black px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg">Scan Now</div>
                                    <div className="p-1.5 bg-gradient-to-br from-yellow-400 via-yellow-200 to-yellow-600 rounded-[2.5rem] shadow-lg">
                                        <div className="bg-white p-4 rounded-[2.2rem] shadow-inner w-[240px] h-[240px] flex items-center justify-center">
                                            <img 
                                                src={getQrImageUrl(generatePromptPayPayload(state.storePromptPayId, state.finalTotal), 400)} 
                                                alt="QR" 
                                                className="w-full h-full object-contain"
                                            />
                                        </div>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-gray-900 font-black text-sm tracking-widest">{state.storePromptPayId}</p>
                                        <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-1">PromptPay QR Code</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white/10 border-4 border-dashed border-white/20 p-12 rounded-[3rem] text-center flex flex-col items-center justify-center min-h-[300px]">
                                    <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-4xl shadow-lg mb-6 text-white animate-pulse">💵</div>
                                    <h3 className="text-3xl font-black mb-2">CASH PAYMENT</h3>
                                    <p className="opacity-60 font-bold uppercase tracking-widest text-xs">Please provide cash to the cashier</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="relative z-10 pt-8 border-t border-white/10 flex justify-between items-center opacity-50">
                    <span className="text-[10px] font-black uppercase tracking-widest">Customer Screen</span>
                    <span className="text-[10px] font-black uppercase tracking-widest">© 2026 Fresh Food</span>
                </div>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #E2E8F0;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #CBD5E1;
                }
            `}</style>
        </div>
    );
}
