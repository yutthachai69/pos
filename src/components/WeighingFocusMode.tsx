'use client';
import { useState } from 'react';
import { XMarkIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

interface WeighingFocusModeProps {
    items: any[];
    onComplete: (updatedItems: any[]) => void;
    onCancel: () => void;
}

export default function WeighingFocusMode({ items, onComplete, onCancel }: WeighingFocusModeProps) {
    // Only process items that haven't been weighed yet
    const unweighedItems = items.filter(item => !item.isWeighed);
    const totalSteps = unweighedItems.length;

    const [currentIndex, setCurrentIndex] = useState(0);
    const [currentInput, setCurrentInput] = useState('');
    const [modifiedItems, setModifiedItems] = useState<any[]>([]);

    if (unweighedItems.length === 0) {
        return null; // Should not render if nothing to weigh
    }

    const currentItem = unweighedItems[currentIndex];

    const handleNumpadClick = (value: string) => {
        if (value === 'del') {
            setCurrentInput(prev => prev.slice(0, -1));
        } else if (value === '.') {
            if (!currentInput.includes('.')) {
                setCurrentInput(prev => prev === '' ? '0.' : prev + '.');
            }
        } else {
            // Limit to 2 decimal places and reasonable length
            if (currentInput.includes('.')) {
                const [, decimal] = currentInput.split('.');
                if (decimal && decimal.length >= 2) return;
            }
            if (currentInput.length < 6) {
                setCurrentInput(prev => prev === '0' && value !== '.' ? value : prev + value);
            }
        }
    };

    const handleNext = () => {
        const weight = parseFloat(currentInput);
        if (isNaN(weight) || weight <= 0) return;

        const newModifiedItems = [
            ...modifiedItems,
            {
                ...currentItem,
                actualWeight: currentInput,
                finalPrice: weight * currentItem.unitPrice,
                isWeighed: true
            }
        ];

        if (currentIndex + 1 < totalSteps) {
            setModifiedItems(newModifiedItems);
            setCurrentIndex(currentIndex + 1);
            setCurrentInput('');
        } else {
            // Finished all unweighed items
            // Merge with the original items array
            const finalItems = items.map(item => {
                const modified = newModifiedItems.find(mi => mi.id === item.id);
                return modified ? modified : item;
            });
            onComplete(finalItems);
        }
    };

    const isLastItem = currentIndex === totalSteps - 1;

    return (
        <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-between pb-safe select-none">

            {/* Top Header */}
            <div className="w-full flex items-center justify-between p-4 border-b border-gray-100 shrink-0">
                <button onClick={onCancel} className="p-2 text-gray-500 hover:text-gray-900 rounded-full bg-gray-50">
                    <XMarkIcon className="w-6 h-6" />
                </button>
                <div className="text-sm font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
                    รายการ {currentIndex + 1} / {totalSteps}
                </div>
                <div className="w-10"></div> {/* Spacer for centering */}
            </div>

            {/* Main Content Area: Item Info */}
            <div className="flex-1 w-full max-w-md flex flex-col shrink-0">
                <div className="p-6 text-center space-y-4">
                    <div className="w-32 h-32 mx-auto bg-gray-100 rounded-full flex items-center justify-center text-6xl shadow-inner border border-gray-200">
                        {/* Using mock emoji based on name or default */}
                        {currentItem.name.includes('ไก่') ? '🍗' : currentItem.name.includes('หมู') ? '🥓' : '📦'}
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 font-prompt leading-tight">{currentItem.name}</h2>
                        <p className="text-gray-500 mt-1 pb-4">
                            คำสั่งซื้อ: <strong className="text-gray-900 text-lg">{currentItem.orderedQty} แพ็ค</strong> (ประมาณ {currentItem.reqWeight} {currentItem.unit})
                        </p>
                        <div className="inline-block bg-primary-50 text-primary-800 border-2 border-primary-200 font-bold text-lg px-6 py-2 rounded-2xl">
                            🎯 หยิบ {currentItem.orderedQty} แพ็ค
                        </div>
                    </div>
                </div>
            </div>

            {/* Numpad Input Area */}
            <div className="w-full max-w-md bg-gray-50 rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] border-t border-gray-100 flex flex-col mt-auto shrink-0 pb-4">

                {/* Weight Display */}
                <div className="w-full p-4 flex justify-center mt-2">
                    <div className="bg-white border-2 border-primary-200 rounded-2xl w-full py-4 px-6 flex justify-between items-center shadow-sm">
                        <span className="text-gray-400 font-bold">น้ำหนักจริง:</span>
                        <div className="flex items-baseline gap-2">
                            <span className={`text-4xl font-bold font-prompt ${currentInput ? 'text-primary-600' : 'text-gray-300'}`}>
                                {currentInput || '0.00'}
                            </span>
                            <span className="text-xl font-bold text-gray-500">kg</span>
                        </div>
                    </div>
                </div>

                {/* Numpad Grid */}
                <div className="grid grid-cols-3 gap-3 p-6 pt-2">
                    {['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', 'del'].map((btn) => (
                        <button
                            key={btn}
                            onClick={() => handleNumpadClick(btn)}
                            className={`h-16 rounded-xl text-2xl font-bold flex items-center justify-center transition-colors shadow-sm
                ${btn === 'del' ? 'bg-red-50 text-red-600 border border-red-100 active:bg-red-100' :
                                    'bg-white text-gray-800 border-b-4 border-gray-200 hover:bg-gray-50 active:border-b-0 active:translate-y-1'}`}
                        >
                            {btn === 'del' ? (
                                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
                                </svg>
                            ) : btn}
                        </button>
                    ))}
                </div>

                {/* Action Button */}
                <div className="px-6 pb-2">
                    <button
                        onClick={handleNext}
                        disabled={!currentInput || parseFloat(currentInput) <= 0}
                        className="w-full h-16 bg-primary-600 text-white text-xl font-bold rounded-2xl shadow-lg transition-transform active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
                    >
                        {isLastItem ? (
                            <>
                                เสร็จสิ้น <CheckCircleIcon className="w-7 h-7" />
                            </>
                        ) : (
                            <>
                                ยืนยัน (ถัดไป) <span className="text-3xl leading-none -mt-1">&rarr;</span>
                            </>
                        )}
                    </button>
                </div>

            </div>
        </div>
    );
}
