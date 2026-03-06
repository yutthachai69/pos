'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface CartItem {
    productId: number;
    name: string;
    price: number;          // base price per kg/unit
    qty: number;            // จำนวนแพ็ค
    unit: string;           // กก. or แพ็ค
    isFrozen: boolean;
    image: string;
}

interface CartContextType {
    items: CartItem[];
    addItem: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
    removeItem: (productId: number) => void;
    updateQty: (productId: number, qty: number) => void;
    clearCart: () => void;
    totalItems: number;
    estimatedTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    // Load from localStorage on mount
    useEffect(() => {
        try {
            const saved = localStorage.getItem('freshfood-cart');
            if (saved) {
                setItems(JSON.parse(saved));
            }
        } catch { }
        setIsLoaded(true);
    }, []);

    // Save to localStorage on change
    useEffect(() => {
        if (isLoaded) {
            localStorage.setItem('freshfood-cart', JSON.stringify(items));
        }
    }, [items, isLoaded]);

    const addItem = (item: Omit<CartItem, 'qty'>, qty = 1) => {
        setItems(prev => {
            const existing = prev.find(i => i.productId === item.productId);
            if (existing) {
                return prev.map(i =>
                    i.productId === item.productId
                        ? { ...i, qty: i.qty + qty }
                        : i
                );
            }
            return [...prev, { ...item, qty }];
        });
    };

    const removeItem = (productId: number) => {
        setItems(prev => prev.filter(i => i.productId !== productId));
    };

    const updateQty = (productId: number, qty: number) => {
        if (qty <= 0) {
            removeItem(productId);
            return;
        }
        setItems(prev =>
            prev.map(i => i.productId === productId ? { ...i, qty } : i)
        );
    };

    const clearCart = () => {
        setItems([]);
    };

    const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
    const estimatedTotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

    return (
        <CartContext.Provider value={{ items, addItem, removeItem, updateQty, clearCart, totalItems, estimatedTotal }}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
}
