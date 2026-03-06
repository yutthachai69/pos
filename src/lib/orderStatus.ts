// Centralized order status configuration
// Used across customer, admin, and ops interfaces for consistent display

export type OrderStatusKey = 'PENDING' | 'PREPARING' | 'ADJUSTMENT' | 'DELIVERING' | 'COMPLETED';

export interface OrderStatusConfig {
    key: OrderStatusKey;
    label: string;
    description: string;
    emoji: string;
    color: string;        // Tailwind bg class
    textColor: string;    // Tailwind text class
    borderColor: string;  // Tailwind border class
    step: number;         // 1-5 for stepper
}

export const ORDER_STATUSES: Record<OrderStatusKey, OrderStatusConfig> = {
    PENDING: {
        key: 'PENDING',
        label: 'รอยืนยัน',
        description: 'ได้รับคำสั่งซื้อแล้ว รอตรวจสอบยอดโอน',
        emoji: '🕒',
        color: 'bg-yellow-100',
        textColor: 'text-yellow-800',
        borderColor: 'border-yellow-200',
        step: 1,
    },
    PREPARING: {
        key: 'PREPARING',
        label: 'กำลังเตรียมสินค้า',
        description: 'กำลังจัดเตรียมสินค้า...',
        emoji: '🔪',
        color: 'bg-orange-100',
        textColor: 'text-orange-800',
        borderColor: 'border-orange-200',
        step: 2,
    },
    ADJUSTMENT: {
        key: 'ADJUSTMENT',
        label: 'สรุปยอด',
        description: 'บิลสรุปยอดมาแล้ว! กรุณาตรวจสอบ',
        emoji: '💰',
        color: 'bg-blue-100',
        textColor: 'text-blue-800',
        borderColor: 'border-blue-200',
        step: 3,
    },
    DELIVERING: {
        key: 'DELIVERING',
        label: 'กำลังจัดส่ง',
        description: 'ไรเดอร์กำลังไปส่ง',
        emoji: '🚚',
        color: 'bg-purple-100',
        textColor: 'text-purple-800',
        borderColor: 'border-purple-200',
        step: 4,
    },
    COMPLETED: {
        key: 'COMPLETED',
        label: 'จัดส่งสำเร็จ',
        description: 'ขอบคุณที่อุดหนุน! (ตรวจสอบสินค้าภายใน 2 ชม.)',
        emoji: '✅',
        color: 'bg-green-100',
        textColor: 'text-green-800',
        borderColor: 'border-green-200',
        step: 5,
    },
};

export const STATUS_STEPS: OrderStatusKey[] = ['PENDING', 'PREPARING', 'ADJUSTMENT', 'DELIVERING', 'COMPLETED'];

export function getStatusConfig(status: string): OrderStatusConfig {
    return ORDER_STATUSES[status as OrderStatusKey] || ORDER_STATUSES.PENDING;
}
