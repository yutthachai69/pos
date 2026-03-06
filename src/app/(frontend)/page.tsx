'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import ProductBottomSheet from '@/components/ProductBottomSheet';
import LoginPromptModal from '@/components/LoginPromptModal';

interface Category {
    id: number;
    name: string;
    slug: string;
    emoji: string | null;
    sort_order: number;
}

interface Product {
    id: number;
    name: string;
    sku: string;
    category_id: number;
    base_price: number;
    wholesale_price: number | null;
    sale_type: string;
    is_frozen: boolean;
    image: string | null;
    category: Category;
}

const bgColors = [
    'bg-orange-100', 'bg-rose-100', 'bg-blue-100', 'bg-red-100',
    'bg-green-100', 'bg-cyan-100', 'bg-yellow-100', 'bg-purple-100',
    'bg-pink-100', 'bg-teal-100',
];

export default function CustomerHome() {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [activeCategory, setActiveCategory] = useState<number | null>(null);
    const [selectedProduct, setSelectedProduct] = useState<any>(null);
    const [isLoginPromptOpen, setIsLoginPromptOpen] = useState(false);
    const { status, data: session } = useSession();
    const isWholesale = session?.user?.type === 'business';

    useEffect(() => {
        Promise.all([
            fetch('/api/admin/products').then(r => r.json()),
            fetch('/api/admin/categories').then(r => r.json()),
        ]).then(([prods, cats]) => {
            setProducts(prods);
            setCategories(cats);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    const handleProductClick = (product: any, e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        if (status === 'unauthenticated') {
            setIsLoginPromptOpen(true);
            return;
        }
        setSelectedProduct({
            id: product.id,
            name: product.name,
            price: isWholesale && product.wholesale_price != null ? product.wholesale_price : product.base_price,
            originalPrice: isWholesale && product.wholesale_price != null ? product.base_price : undefined,
            unit: product.sale_type === 'per_weight' ? 'กก.' : 'แพ็ค',
            image: product.image || '📦',
            isFrozen: product.is_frozen,
        });
    };

    const isImageUrl = (str: string) => str.startsWith('/') || str.startsWith('http');

    // Filter products
    const filtered = products.filter(p => {
        const matchesSearch = search === '' ||
            p.name.toLowerCase().includes(search.toLowerCase()) ||
            p.sku.toLowerCase().includes(search.toLowerCase());
        const matchesCategory = activeCategory === null || p.category_id === activeCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="space-y-6">
            {/* Search Bar */}
            <div className="relative">
                <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="ค้นหาสินค้า เช่น อกไก่, SB912, กุ้ง..."
                    className="w-full pl-12 pr-10 py-3.5 bg-white border border-gray-200 rounded-2xl text-sm shadow-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all placeholder:text-gray-400"
                />
                {search && (
                    <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        <XMarkIcon className="w-5 h-5" />
                    </button>
                )}
            </div>

            {/* Category Filter Tabs */}
            <div className="flex overflow-x-auto pb-2 -mx-4 px-4 gap-2 snap-x snap-mandatory hide-scrollbar">
                <button
                    onClick={() => setActiveCategory(null)}
                    className={`flex-shrink-0 snap-start px-4 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap ${activeCategory === null
                            ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30'
                            : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300'
                        }`}
                >
                    ทั้งหมด
                </button>
                {categories.map((cat, i) => (
                    <button
                        key={cat.id}
                        onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                        className={`flex-shrink-0 snap-start px-4 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${activeCategory === cat.id
                                ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30'
                                : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300'
                            }`}
                    >
                        <span>{cat.emoji || '📁'}</span> {cat.name}
                    </button>
                ))}
            </div>

            {/* Results Count */}
            {(search || activeCategory !== null) && (
                <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                        พบ <strong className="text-gray-900">{filtered.length}</strong> รายการ
                        {search && <> สำหรับ "<strong className="text-primary-600">{search}</strong>"</>}
                        {activeCategory !== null && (
                            <> ในหมวด <strong className="text-primary-600">{categories.find(c => c.id === activeCategory)?.name}</strong></>
                        )}
                    </span>
                    {(search || activeCategory !== null) && (
                        <button onClick={() => { setSearch(''); setActiveCategory(null); }} className="text-primary-600 font-medium hover:underline text-xs">
                            ล้างตัวกรอง
                        </button>
                    )}
                </div>
            )}

            {/* Product Grid */}
            {loading ? (
                <div className="text-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto"></div></div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                    <span className="text-5xl">🔍</span>
                    <p className="text-gray-500 text-lg font-prompt">ไม่พบสินค้าที่ค้นหา</p>
                    <p className="text-gray-400 text-sm">ลองเปลี่ยนคำค้นหาหรือเลือกหมวดหมู่อื่น</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
                    {filtered.map((product) => (
                        <div
                            key={product.id}
                            onClick={() => handleProductClick(product)}
                            className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group relative cursor-pointer active:scale-[0.98]"
                        >
                            {/* Tags */}
                            <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1">
                                {product.is_frozen ? (
                                    <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-200">
                                        ❄️ แช่แข็ง
                                    </span>
                                ) : (
                                    <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded border border-green-200">
                                        🌿 สด
                                    </span>
                                )}
                            </div>

                            {/* Mobile add button */}
                            <button
                                onClick={(e) => handleProductClick(product, e)}
                                className="absolute bottom-[4.5rem] right-2.5 z-20 w-9 h-9 bg-primary-600 text-white rounded-full flex justify-center items-center shadow-lg hover:bg-primary-700 md:hidden"
                            >
                                <span className="text-lg leading-none font-bold">+</span>
                            </button>

                            {/* Image */}
                            <div className="aspect-square bg-gray-50 flex items-center justify-center group-hover:scale-105 transition-transform duration-300 overflow-hidden">
                                {product.image && isImageUrl(product.image) ? (
                                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-6xl">{product.image || '📦'}</span>
                                )}
                            </div>

                            <div className="p-3 md:p-4 border-t border-gray-50">
                                {/* Category tag */}
                                <span className="text-[10px] text-gray-400 font-medium">
                                    {product.category?.emoji} {product.category?.name}
                                </span>
                                <h3 className="text-gray-900 font-medium truncate text-sm md:text-base mt-0.5" title={product.name}>
                                    {product.name}
                                </h3>
                                <p className="text-[10px] text-gray-400 font-mono">{product.sku}</p>

                                <div className="flex items-end gap-1 mt-2 mb-2 md:mb-3">
                                    <span className="text-primary-600 font-bold text-lg md:text-xl">
                                        ฿{isWholesale && product.wholesale_price != null ? product.wholesale_price : product.base_price}
                                    </span>
                                    {isWholesale && product.wholesale_price != null && (
                                        <span className="text-gray-300 text-xs line-through mb-0.5 ml-1">฿{product.base_price}</span>
                                    )}
                                    <span className="text-gray-400 text-xs mb-0.5">/ {product.sale_type === 'per_weight' ? 'กก.' : 'แพ็ค'}</span>
                                </div>

                                <button
                                    onClick={(e) => handleProductClick(product, e)}
                                    className="w-full bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-600 hover:text-white font-medium py-2 rounded-lg transition-colors items-center justify-center gap-1 hidden md:flex text-sm"
                                >
                                    <span className="text-lg leading-none">+</span> เพิ่มลงตะกร้า
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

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
