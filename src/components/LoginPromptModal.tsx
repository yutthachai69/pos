'use client';

import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { ExclamationTriangleIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface LoginPromptModalProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
}

export default function LoginPromptModal({ isOpen, setIsOpen }: LoginPromptModalProps) {
    const router = useRouter();

    const handleLoginClick = () => {
        setIsOpen(false);
        router.push('/login');
    };

    return (
        <Transition.Root show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-50" onClose={setIsOpen}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 transition-opacity backdrop-blur-sm" />
                </Transition.Child>

                <div className="fixed inset-0 z-10 overflow-y-auto">
                    <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                            enterTo="opacity-100 translate-y-0 sm:scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 translate-y-0 sm:scale-100"
                            leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                        >
                            <Dialog.Panel className="relative transform overflow-hidden rounded-2xl bg-white px-4 pb-4 pt-5 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-sm sm:p-6 w-full">
                                <div className="absolute right-0 top-0 hidden pr-4 pt-4 sm:block">
                                    <button
                                        type="button"
                                        className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                                        onClick={() => setIsOpen(false)}
                                    >
                                        <span className="sr-only">Close</span>
                                        <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                                    </button>
                                </div>
                                <div>
                                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100">
                                        <ExclamationTriangleIcon className="h-8 w-8 text-orange-600" aria-hidden="true" />
                                    </div>
                                    <div className="mt-5 text-center sm:mt-6">
                                        <Dialog.Title as="h3" className="text-xl font-bold leading-6 text-gray-900 font-prompt">
                                            กรุณาเข้าสู่ระบบ
                                        </Dialog.Title>
                                        <div className="mt-2">
                                            <p className="text-sm text-gray-500">
                                                คุณจำเป็นต้องเข้าสู่ระบบก่อน จึงจะสามารถเพิ่มสินค้าลงในตะกร้าและสั่งทำรายการต่อได้ค่ะ
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-6 sm:mt-8 flex flex-col gap-3">
                                    <button
                                        type="button"
                                        className="inline-flex w-full justify-center rounded-xl bg-primary-600 px-3 py-3.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors"
                                        onClick={handleLoginClick}
                                    >
                                        ไปหน้าเข้าสู่ระบบ
                                    </button>
                                    <button
                                        type="button"
                                        className="inline-flex w-full justify-center rounded-xl bg-white px-3 py-3.5 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 sm:col-start-1 sm:mt-0 transition-colors"
                                        onClick={() => setIsOpen(false)}
                                    >
                                        ไว้คราวหน้า
                                    </button>
                                </div>
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition.Root>
    );
}
