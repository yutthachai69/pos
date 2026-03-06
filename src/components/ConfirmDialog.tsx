'use client';

import { useEffect, useRef } from 'react';

interface ConfirmDialogProps {
    open: boolean;
    title?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
    onCancel: () => void;
    showCancel?: boolean; // false = alert mode (only OK)
}

export default function ConfirmDialog({
    open,
    title,
    message,
    confirmText = 'ตกลง',
    cancelText = 'ยกเลิก',
    variant = 'danger',
    onConfirm,
    onCancel,
    showCancel = true,
}: ConfirmDialogProps) {
    const confirmRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (open) confirmRef.current?.focus();
    }, [open]);

    if (!open) return null;

    const colors = {
        danger: { bg: 'bg-red-600 hover:bg-red-700', icon: '⚠️', ring: 'ring-red-100' },
        warning: { bg: 'bg-yellow-500 hover:bg-yellow-600', icon: '⚡', ring: 'ring-yellow-100' },
        info: { bg: 'bg-blue-600 hover:bg-blue-700', icon: 'ℹ️', ring: 'ring-blue-100' },
    }[variant];

    return (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onCancel}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in" onClick={e => e.stopPropagation()}>
                <div className="p-6 text-center">
                    <div className={`w-14 h-14 rounded-full ${colors.ring} bg-white ring-8 mx-auto flex items-center justify-center text-2xl mb-4`}>
                        {colors.icon}
                    </div>
                    {title && <h3 className="text-lg font-bold text-gray-900 mb-2 font-prompt">{title}</h3>}
                    <p className="text-gray-600 text-sm whitespace-pre-line">{message}</p>
                </div>
                <div className="flex gap-3 p-4 pt-0">
                    {showCancel && (
                        <button onClick={onCancel} className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors">
                            {cancelText}
                        </button>
                    )}
                    <button ref={confirmRef} onClick={onConfirm} className={`flex-1 py-3 ${colors.bg} text-white font-bold rounded-xl transition-colors shadow-lg`}>
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
