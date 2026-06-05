'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    ChartBarIcon,
    CubeIcon,
    TagIcon,
    ClipboardDocumentListIcon,
    UsersIcon,
    PlusCircleIcon,
    ShoppingBagIcon,
    DocumentChartBarIcon,
} from '@heroicons/react/24/outline';

const navItems = [
    { href: '/admin', label: 'Dashboard', icon: ChartBarIcon },
    { href: '/admin/pos', label: 'POS Mode (หน้าร้าน)', icon: ShoppingBagIcon },
    { href: '/admin/categories', label: 'จัดการหมวดหมู่', icon: TagIcon },
    { href: '/admin/products', label: 'จัดการสินค้า', icon: CubeIcon },
    { href: '/admin/orders', label: 'จัดการออเดอร์', icon: ClipboardDocumentListIcon },
    { href: '/admin/orders/create', label: 'สร้างออเดอร์ใหม่', icon: PlusCircleIcon },
    { href: '/admin/reports/daily', label: 'สรุปยอดประจำวัน', icon: DocumentChartBarIcon },
    { href: '/admin/users', label: 'จัดการผู้ใช้', icon: UsersIcon },
];

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();

    // POS runs full-screen — no sidebar, no padding
    if (pathname === '/admin/pos') {
        return <>{children}</>;
    }

    return (
        <div className="min-h-screen bg-slate-100 flex">
            {/* Sidebar */}
            <aside className="w-64 bg-slate-800 text-white flex-shrink-0 hidden md:flex flex-col print:hidden d-print-none">
                <Link href="/admin" className="p-5 text-xl font-bold border-b border-slate-700 font-prompt flex items-center gap-2">
                    🛒 <span>Admin Panel</span>
                </Link>
                <nav className="flex-1 p-3 space-y-1">
                    {navItems.map(item => {
                        const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive
                                    ? 'bg-primary-600 text-white shadow-lg'
                                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                                    }`}
                            >
                                <item.icon className="w-5 h-5 flex-shrink-0" />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>
                <div className="p-4 border-t border-slate-700">
                    <Link href="/" className="text-xs text-slate-400 hover:text-white transition-colors">
                        ← กลับหน้าร้าน
                    </Link>
                </div>
            </aside>

            {/* Mobile Nav */}
            <div className="md:hidden fixed bottom-0 left-0 w-full bg-slate-800 border-t border-slate-700 z-50 print:hidden d-print-none">
                <div className="flex justify-around py-2">
                    {navItems.map(item => {
                        const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
                        return (
                            <Link key={item.href} href={item.href} className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] ${isActive ? 'text-primary-400' : 'text-slate-400'}`}>
                                <item.icon className="w-5 h-5" />
                                {item.label.replace('จัดการ', '')}
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* Main Content */}
            <main className="flex-1 p-4 sm:p-8 overflow-auto pb-20 md:pb-8 print:p-0 print:pb-0">
                {children}
            </main>
        </div>
    );
}
