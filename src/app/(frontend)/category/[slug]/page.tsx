'use client';
import Image from 'next/image';
import { use, useState } from 'react';
import { useSession } from 'next-auth/react';
import ProductBottomSheet from '@/components/ProductBottomSheet';
import LoginPromptModal from '@/components/LoginPromptModal';

export default function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = use(params);
    const [selectedProduct, setSelectedProduct] = useState<any>(null);
    const [isLoginPromptOpen, setIsLoginPromptOpen] = useState(false);
    const { status } = useSession();

    const handleProductClick = (product: any, e?: React.MouseEvent) => {
        if (e) e.stopPropagation();

        if (status === 'unauthenticated') {
            setIsLoginPromptOpen(true);
            return;
        }

        setSelectedProduct(product);
    };

    // Mock products based on category
    const products = [
        { id: 1, name: 'อกไก่ลอกหนัง สด (CP)', price: 85, originalPrice: 95, unit: 'กก.', isFrozen: false, image: '🍗' },
        { id: 2, name: 'น่องติดสะโพกไก่ สด', price: 70, originalPrice: 75, unit: 'กก.', isFrozen: false, image: '🍗' },
        { id: 3, name: 'ปีกบนไก่ (ปีกเนื้อ) แช่แข็ง', price: 110, originalPrice: 125, unit: 'กก.', isFrozen: true, image: '🍗' },
        { id: 4, name: 'โครงไก่ สำหรับต้มน้ำซุป', price: 30, originalPrice: 35, unit: 'กก.', isFrozen: false, image: '🍗' },
        { id: 5, name: 'เนื้อไก่บด (มัน 10%) สด', price: 80, originalPrice: 90, unit: 'กก.', isFrozen: false, image: '🍗' },
        { id: 6, name: 'สันในไก่ พรีเมียม สด', price: 105, originalPrice: 115, unit: 'กก.', isFrozen: false, image: '🍗' },
    ];

    return (
        <div className="flex flex-col md:flex-row gap-8 pb-16 md:pb-0">

            {/* Sidebar Filters */}
            <aside className="w-full md:w-64 flex-shrink-0 space-y-8 hidden md:block">
                <div>
                    <h3 className="text-lg font-bold text-gray-900 font-prompt mb-4 border-b pb-2">สถานะสินค้า</h3>
                    <div className="space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <input type="checkbox" className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500" defaultChecked />
                            <span className="text-gray-700 group-hover:text-primary-600 transition-colors">🌿 ของสด (Chilled)</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <input type="checkbox" className="w-5 h-5 rounded border-gray-300 text-secondary-600 focus:ring-secondary-500" defaultChecked />
                            <span className="text-gray-700 group-hover:text-secondary-600 transition-colors">❄️ แช่แข็ง (Frozen)</span>
                        </label>
                    </div>
                </div>

                <div>
                    <h3 className="text-lg font-bold text-gray-900 font-prompt mb-4 border-b pb-2">ส่วนตัด (Cuts)</h3>
                    <div className="space-y-3">
                        {['เนื้อล้วน', 'ติดกระดูก', 'เครื่องใน', 'บด/สับ', 'สไลด์'].map((cut) => (
                            <label key={cut} className="flex items-center gap-3 cursor-pointer group">
                                <input type="checkbox" className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                                <span className="text-gray-700 group-hover:text-primary-600 transition-colors">{cut}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </aside>

            {/* Mobile Category Filters (Horizontal Scroll) */}
            <div className="md:hidden flex overflow-x-auto gap-2 pb-2 -mx-4 px-4 hide-scrollbar select-none">
                <button className="flex-shrink-0 px-4 py-1.5 bg-primary-600 text-white rounded-full text-sm font-medium">ทั้งหมด</button>
                <button className="flex-shrink-0 px-4 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-full text-sm font-medium">🌿 ของสด</button>
                <button className="flex-shrink-0 px-4 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-full text-sm font-medium">❄️ แช่แข็ง</button>
                <button className="flex-shrink-0 px-4 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-full text-sm font-medium">เนื้อล้วน</button>
            </div>

            {/* Product Grid */}
            <div className="flex-1 mt-4 md:mt-0">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-xl md:text-2xl font-bold text-gray-900 font-prompt capitalize">หมวดหมู่: {slug}</h1>
                    <span className="text-gray-500 text-xs md:text-sm">{products.length} รายการ</span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                    {products.map((product) => (
                        <div
                            key={product.id}
                            onClick={() => handleProductClick(product)}
                            className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group relative block cursor-pointer active:scale-[0.98]"
                        >

                            {/* Product Status Tags */}
                            <div className="absolute top-2 left-2 md:top-3 md:left-3 z-10 flex flex-col gap-1">
                                {product.isFrozen ? (
                                    <span className="bg-secondary-100 text-secondary-700 text-[10px] md:text-xs font-bold px-1.5 py-0.5 md:px-2 md:py-1 rounded shadow-sm border border-secondary-200 bg-opacity-90 backdrop-blur-sm">
                                        ❄️ แช่แข็ง
                                    </span>
                                ) : (
                                    <span className="bg-primary-100 text-primary-700 text-[10px] md:text-xs font-bold px-1.5 py-0.5 md:px-2 md:py-1 rounded shadow-sm border border-primary-200 bg-opacity-90 backdrop-blur-sm">
                                        🌿 สด
                                    </span>
                                )}
                            </div>

                            {/* Add to Cart Floating Button (Mobile friendly) */}
                            <button
                                onClick={(e) => handleProductClick(product, e)}
                                className="absolute bottom-[90px] md:bottom-[110px] right-2 z-20 w-8 h-8 md:w-10 md:h-10 bg-primary-600 text-white rounded-full flex justify-center items-center shadow-lg hover:bg-primary-700"
                            >
                                <span className="text-lg md:text-xl leading-none font-bold">+</span>
                            </button>

                            {/* Product Image Placeholder */}
                            <div className="aspect-square bg-gray-50 flex items-center justify-center text-6xl md:text-7xl group-hover:scale-105 transition-transform duration-300">
                                {product.image}
                            </div>

                            <div className="p-3 md:p-4 border-t border-gray-50">
                                <h3 className="text-gray-900 font-medium text-sm md:text-base line-clamp-2 min-h-[2.5rem] md:min-h-[3rem] mb-1">{product.name}</h3>

                                {/* 2-Line Pricing Idea from UX brief */}
                                <div className="flex flex-col mb-2 md:mb-4">
                                    <div className="flex items-baseline gap-1 md:gap-2">
                                        <span className="text-primary-700 font-bold text-lg md:text-xl">฿{product.price}</span>
                                        <span className="text-gray-500 text-xs md:text-sm">/ {product.unit}</span>
                                    </div>
                                    <span className="text-gray-400 text-[10px] md:text-xs mt-0.5">
                                        ประมาณ ฿{(product.price / 2).toFixed(2)} / แพ็ค (500g)
                                    </span>
                                </div>

                                <div className="hidden md:flex items-center justify-between border border-gray-200 rounded-lg p-1 bg-gray-50 mb-2">
                                    <div className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-primary-600 hover:bg-white rounded-md transition-colors font-bold text-lg pointer-events-none">-</div>
                                    <span className="font-medium text-gray-900 w-8 text-center pointer-events-none">1</span>
                                    <div className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-primary-600 hover:bg-white rounded-md transition-colors font-bold text-lg pointer-events-none">+</div>
                                </div>
                                <div className="hidden md:flex w-full bg-primary-600 text-white hover:bg-primary-700 font-medium py-2 rounded-lg transition-colors items-center justify-center gap-2 pointer-events-none">
                                    เพิ่มลงตะกร้า (แพ็ค)
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Bottom Sheet Modal */}
            {selectedProduct && (
                <ProductBottomSheet
                    isOpen={!!selectedProduct}
                    setIsOpen={(isOpen) => !isOpen && setSelectedProduct(null)}
                    product={selectedProduct}
                />
            )}
            {/* Login Prompt Modal */}
            <LoginPromptModal
                isOpen={isLoginPromptOpen}
                setIsOpen={setIsLoginPromptOpen}
            />
        </div>
    );
}
