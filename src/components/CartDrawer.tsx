'use client';
import { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, ShoppingBagIcon, PlusIcon, MinusIcon, TrashIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';

export default function CartDrawer({ isOpen, setIsOpen }: { isOpen: boolean; setIsOpen: (val: boolean) => void }) {
    const { items, updateQty, removeItem, totalItems, estimatedTotal, clearCart } = useCart();

    // Group items by temperature
    const chilledItems = items.filter(i => !i.isFrozen);
    const frozenItems = items.filter(i => i.isFrozen);

    const deliveryFee = 50;
    const freeDeliveryThreshold = 500;
    const progressPercent = Math.min((estimatedTotal / freeDeliveryThreshold) * 100, 100);
    const isFreeDelivery = estimatedTotal >= freeDeliveryThreshold;

    return (
        <Transition.Root show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-[100]" onClose={setIsOpen}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-in-out duration-500"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in-out duration-500"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" />
                </Transition.Child>

                <div className="fixed inset-0 overflow-hidden">
                    <div className="absolute inset-0 overflow-hidden">
                        <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
                            <Transition.Child
                                as={Fragment}
                                enter="transform transition ease-in-out duration-500"
                                enterFrom="translate-x-full"
                                enterTo="translate-x-0"
                                leave="transform transition ease-in-out duration-500"
                                leaveFrom="translate-x-0"
                                leaveTo="translate-x-full"
                            >
                                <Dialog.Panel className="pointer-events-auto w-screen max-w-md">
                                    <div className="flex h-full flex-col bg-white shadow-xl">

                                        {/* Header */}
                                        <div className="flex items-center justify-between px-4 py-4 sm:px-6 border-b border-gray-100">
                                            <Dialog.Title className="text-lg font-bold text-gray-900 font-prompt flex items-center gap-2">
                                                <ShoppingBagIcon className="w-6 h-6 text-primary-600" />
                                                ตะกร้าสินค้า ({totalItems})
                                            </Dialog.Title>
                                            <div className="flex items-center gap-2">
                                                {items.length > 0 && (
                                                    <button
                                                        onClick={clearCart}
                                                        className="text-xs text-red-500 hover:text-red-700 underline"
                                                    >
                                                        ล้างตะกร้า
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    className="rounded-md bg-white text-gray-400 hover:text-gray-500"
                                                    onClick={() => setIsOpen(false)}
                                                >
                                                    <XMarkIcon className="h-6 w-6" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Cart Items */}
                                        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
                                            {items.length === 0 ? (
                                                <div className="text-center py-16 text-gray-400">
                                                    <ShoppingBagIcon className="w-16 h-16 mx-auto mb-4 opacity-30" />
                                                    <p className="text-lg font-medium">ตะกร้าว่างเปล่า</p>
                                                    <p className="text-sm mt-1">เลือกสินค้าเพิ่มเข้ามาได้เลย!</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-6">
                                                    {/* Chilled Items */}
                                                    {chilledItems.length > 0 && (
                                                        <div>
                                                            <h3 className="text-sm font-bold text-green-700 mb-3 flex items-center gap-1">
                                                                🌿 ของสด (Chilled) — {chilledItems.length} รายการ
                                                            </h3>
                                                            <ul className="divide-y divide-gray-100">
                                                                {chilledItems.map(item => (
                                                                    <li key={item.productId} className="py-3 flex items-center gap-3">
                                                                        <span className="text-2xl w-10 text-center flex-shrink-0">{item.image}</span>
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="font-medium text-gray-900 text-sm truncate">{item.name}</p>
                                                                            <p className="text-xs text-gray-500">฿{item.price} / {item.unit}</p>
                                                                        </div>
                                                                        <div className="flex items-center gap-1 bg-gray-50 rounded-lg border border-gray-200 p-0.5">
                                                                            <button onClick={() => updateQty(item.productId, item.qty - 1)} className="w-7 h-7 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded">
                                                                                <MinusIcon className="w-3.5 h-3.5" />
                                                                            </button>
                                                                            <span className="w-6 text-center text-sm font-bold">{item.qty}</span>
                                                                            <button onClick={() => updateQty(item.productId, item.qty + 1)} className="w-7 h-7 flex items-center justify-center text-primary-600 hover:bg-primary-50 rounded">
                                                                                <PlusIcon className="w-3.5 h-3.5" />
                                                                            </button>
                                                                        </div>
                                                                        <div className="text-right w-16 flex-shrink-0">
                                                                            <p className="font-bold text-sm text-gray-900">฿{(item.price * item.qty).toFixed(0)}</p>
                                                                        </div>
                                                                        <button onClick={() => removeItem(item.productId)} className="text-gray-300 hover:text-red-500 ml-1">
                                                                            <TrashIcon className="w-4 h-4" />
                                                                        </button>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}

                                                    {/* Frozen Items */}
                                                    {frozenItems.length > 0 && (
                                                        <div>
                                                            <h3 className="text-sm font-bold text-blue-700 mb-3 flex items-center gap-1">
                                                                ❄️ แช่แข็ง (Frozen) — {frozenItems.length} รายการ
                                                            </h3>
                                                            <ul className="divide-y divide-gray-100">
                                                                {frozenItems.map(item => (
                                                                    <li key={item.productId} className="py-3 flex items-center gap-3">
                                                                        <span className="text-2xl w-10 text-center flex-shrink-0">{item.image}</span>
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="font-medium text-gray-900 text-sm truncate">{item.name}</p>
                                                                            <p className="text-xs text-gray-500">฿{item.price} / {item.unit}</p>
                                                                        </div>
                                                                        <div className="flex items-center gap-1 bg-gray-50 rounded-lg border border-gray-200 p-0.5">
                                                                            <button onClick={() => updateQty(item.productId, item.qty - 1)} className="w-7 h-7 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded">
                                                                                <MinusIcon className="w-3.5 h-3.5" />
                                                                            </button>
                                                                            <span className="w-6 text-center text-sm font-bold">{item.qty}</span>
                                                                            <button onClick={() => updateQty(item.productId, item.qty + 1)} className="w-7 h-7 flex items-center justify-center text-primary-600 hover:bg-primary-50 rounded">
                                                                                <PlusIcon className="w-3.5 h-3.5" />
                                                                            </button>
                                                                        </div>
                                                                        <div className="text-right w-16 flex-shrink-0">
                                                                            <p className="font-bold text-sm text-gray-900">฿{(item.price * item.qty).toFixed(0)}</p>
                                                                        </div>
                                                                        <button onClick={() => removeItem(item.productId)} className="text-gray-300 hover:text-red-500 ml-1">
                                                                            <TrashIcon className="w-4 h-4" />
                                                                        </button>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Footer Summary */}
                                        {items.length > 0 && (
                                            <div className="border-t border-gray-200 px-4 sm:px-6 py-4 space-y-4 bg-gray-50">

                                                {/* Free Delivery Progress */}
                                                <div>
                                                    <div className="flex justify-between items-center text-xs mb-1.5">
                                                        <span className="text-gray-500">
                                                            {isFreeDelivery
                                                                ? '🎉 ส่งฟรี!'
                                                                : `อีก ฿${(freeDeliveryThreshold - estimatedTotal).toFixed(0)} ส่งฟรี`}
                                                        </span>
                                                        <span className="font-bold text-gray-700">฿{freeDeliveryThreshold}</span>
                                                    </div>
                                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                                        <div
                                                            className={`h-2 rounded-full transition-all duration-500 ${isFreeDelivery ? 'bg-primary-500' : 'bg-yellow-400'}`}
                                                            style={{ width: `${progressPercent}%` }}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Price Summary */}
                                                <div className="space-y-2 text-sm">
                                                    <div className="flex justify-between text-gray-600">
                                                        <span>ค่าสินค้า (ประมาณ)</span>
                                                        <span>฿{estimatedTotal.toFixed(0)}</span>
                                                    </div>
                                                    <div className="flex justify-between text-gray-600">
                                                        <span>ค่าจัดส่ง</span>
                                                        <span>{isFreeDelivery ? <span className="text-green-600 font-medium">ฟรี!</span> : `฿${deliveryFee}`}</span>
                                                    </div>
                                                    <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-gray-200">
                                                        <span>รวมยอดประมาณ</span>
                                                        <span>฿{(estimatedTotal + (isFreeDelivery ? 0 : deliveryFee)).toFixed(0)}</span>
                                                    </div>
                                                </div>

                                                {/* Price disclaimer */}
                                                <p className="text-[11px] text-gray-400 leading-relaxed">
                                                    * ยอดรวมเป็นการประมาณจากน้ำหนักมาตรฐาน ยอดจริงจะคำนวณหลังชั่งน้ำหนักจริง
                                                </p>

                                                {/* Checkout Button */}
                                                <Link
                                                    href="/checkout"
                                                    onClick={() => setIsOpen(false)}
                                                    className="block w-full text-center bg-primary-600 text-white py-4 rounded-2xl font-bold hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/30"
                                                >
                                                    สั่งซื้อ ({totalItems} รายการ) — ฿{(estimatedTotal + (isFreeDelivery ? 0 : deliveryFee)).toFixed(0)}
                                                </Link>
                                            </div>
                                        )}

                                    </div>
                                </Dialog.Panel>
                            </Transition.Child>
                        </div>
                    </div>
                </div>
            </Dialog>
        </Transition.Root>
    );
}
