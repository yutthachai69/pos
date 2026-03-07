'use client';
import { Fragment, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, PlusIcon, MinusIcon } from '@heroicons/react/24/outline';
import { useCart } from '@/context/CartContext';

interface ProductBottomSheetProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    product: {
        id: string | number;
        name: string;
        price: number;
        originalPrice?: number;
        unit: string;
        isFrozen?: boolean;
        image: string;
        totalStock?: number;
    };
}

export default function ProductBottomSheet({ isOpen, setIsOpen, product }: ProductBottomSheetProps) {
    const [quantity, setQuantity] = useState(1);
    const { addItem } = useCart();

    const handleAddToCart = () => {
        addItem({
            productId: Number(product.id),
            name: product.name,
            price: product.price,
            unit: product.unit,
            isFrozen: product.isFrozen || false,
            image: product.image,
        }, quantity);
        setIsOpen(false);
        setQuantity(1);
    };

    return (
        <Transition.Root show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-[100]" onClose={setIsOpen}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" />
                </Transition.Child>

                <div className="fixed inset-0 overflow-hidden flex items-end sm:items-center justify-center">
                    <Transition.Child
                        as={Fragment}
                        enter="transform transition ease-out duration-300"
                        enterFrom="translate-y-full sm:translate-y-8 sm:scale-95 sm:opacity-0"
                        enterTo="translate-y-0 sm:scale-100 sm:opacity-100"
                        leave="transform transition ease-in duration-200"
                        leaveFrom="translate-y-0 sm:scale-100 sm:opacity-100"
                        leaveTo="translate-y-full sm:translate-y-8 sm:scale-95 sm:opacity-0"
                    >
                        <Dialog.Panel className="w-full max-w-lg bg-white sm:rounded-2xl rounded-t-3xl shadow-2xl overflow-hidden flex flex-col pb-safe">

                            {/* Header / Draggable Area (visual only) */}
                            <div className="relative pt-4 pb-2 px-4 flex justify-center items-center shrink-0">
                                <div className="w-12 h-1.5 bg-gray-200 rounded-full sm:hidden absolute top-3 left-1/2 -translate-x-1/2" />
                                <button
                                    type="button"
                                    className="absolute right-4 top-4 text-gray-400 hover:text-gray-500 bg-gray-100 rounded-full p-1"
                                    onClick={() => setIsOpen(false)}
                                >
                                    <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                                </button>
                            </div>

                            {/* Scrollable Content */}
                            <div className="px-6 pb-6 overflow-y-auto max-h-[70vh]">
                                <div className="flex gap-4 items-start border-b border-gray-100 pb-6">
                                    {/* Image Placeholder */}
                                    <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gray-50 rounded-2xl flex items-center justify-center text-5xl sm:text-6xl border border-gray-100 shrink-0">
                                        {product.image}
                                    </div>
                                    <div className="pt-2">
                                        <h2 className="text-xl font-bold text-gray-900 font-prompt leading-tight">{product.name}</h2>
                                        <div className="mt-2 flex items-end gap-2">
                                            <div className="text-primary-600 font-bold text-2xl">
                                                 ฿{product.price} <span className="text-sm font-normal text-gray-500">/ {product.unit}</span>
                                            </div>
                                            {product.originalPrice != null && product.originalPrice > product.price && (
                                                <div className="text-sm text-gray-300 line-through pb-1">฿{product.originalPrice}</div>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {product.isFrozen && (
                                                <span className="bg-secondary-100 text-secondary-700 text-[10px] font-bold px-2 py-0.5 rounded border border-secondary-200">
                                                    ❄️ แช่แข็ง
                                                </span>
                                            )}
                                            {product.totalStock !== undefined && (
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${product.totalStock <= 0 ? 'bg-red-50 text-red-600 border-red-100' : 'bg-green-50 text-green-600 border-green-100'}`}>
                                                    {product.totalStock <= 0 ? '⏳ จะมีสินค้าเร็วๆนี้' : `สต็อก: ${product.totalStock} ${product.unit}`}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="py-6 space-y-6">
                                    {/* Options Example (Could be dynamic) */}
                                    <div>
                                        <h3 className="font-bold text-gray-900 mb-3">รูปแบบ (ตัวเลือก)</h3>
                                        <div className="grid grid-cols-2 gap-3">
                                            <label className="border-2 border-primary-500 bg-primary-50 rounded-xl p-3 flex items-center gap-2 cursor-pointer transition-colors relative">
                                                <input type="radio" name="variant" className="text-primary-600 focus:ring-primary-500" defaultChecked />
                                                <span className="font-medium text-primary-900">แบบชิ้นปกติ</span>
                                            </label>
                                            <label className="border-2 border-gray-100 hover:border-gray-200 bg-white rounded-xl p-3 flex items-center gap-2 cursor-pointer transition-colors">
                                                <input type="radio" name="variant" className="text-primary-600" />
                                                <span className="font-medium text-gray-700">หั่นชิ้นเต๋า</span>
                                            </label>
                                        </div>
                                    </div>

                                    {/* Quantity */}
                                    <div className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                        <span className="font-bold text-gray-900">จำนวนที่ต้องการ</span>
                                        <div className="flex items-center gap-4 bg-white rounded-lg border border-gray-200 p-1 shadow-sm">
                                            <button
                                                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                                className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-50 rounded-md active:bg-gray-100"
                                            >
                                                <MinusIcon className="w-5 h-5" />
                                            </button>
                                            <span className="w-8 text-center font-bold text-lg text-gray-900">{quantity}</span>
                                            <button
                                                onClick={() => setQuantity(quantity + 1)}
                                                className="w-10 h-10 flex items-center justify-center text-primary-600 hover:bg-primary-50 rounded-md active:bg-primary-100"
                                            >
                                                <PlusIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Sticky Footer */}
                            <div className="p-4 bg-white border-t border-gray-100 drop-shadow-[0_-4px_10px_rgba(0,0,0,0.05)] shrink-0">
                                <button
                                    type="button"
                                    onClick={handleAddToCart}
                                    disabled={product.totalStock !== undefined && product.totalStock <= 0}
                                    className={`w-full flex justify-between items-center font-bold py-4 px-6 rounded-2xl transition-all shadow-lg ${
                                        product.totalStock !== undefined && product.totalStock <= 0
                                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none'
                                        : 'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 shadow-primary-600/30'
                                    }`}
                                >
                                    <span className="text-lg">
                                        {product.totalStock !== undefined && product.totalStock <= 0 
                                            ? 'จะมีสินค้าเร็วๆนี้' 
                                            : 'เพิ่มลงตะกร้า'}
                                    </span>
                                    {(!product.totalStock || product.totalStock > 0) && (
                                        <span className="bg-white/20 px-3 py-1 rounded-lg">฿{product.price * quantity}</span>
                                    )}
                                </button>
                            </div>

                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </Dialog>
        </Transition.Root>
    );
}
