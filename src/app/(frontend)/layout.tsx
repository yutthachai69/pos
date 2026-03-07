'use client';
import { useState } from 'react';
import { ShoppingCartIcon, MagnifyingGlassIcon, UserIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';
import { useSession } from 'next-auth/react';
import CartDrawer from '@/components/CartDrawer';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';

export default function FrontendLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { data: session, status } = useSession();
  const isLoggedIn = status === 'authenticated';
  const role = session?.user?.role;
  const { totalItems } = useCart();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Notification Bar - Next Delivery Slot */}
      <div className="bg-primary-600 text-white text-sm py-2 px-4 text-center font-medium print:hidden d-print-none">
        🚀 สั่งตอนนี้ ส่งเร็วสุด: <span className="font-bold underline">พรุ่งนี้ 08:00 - 10:00 น.</span>
      </div>

      {/* Main Navigation Header */}
      <header className="bg-white sticky top-0 z-50 shadow-sm print:hidden d-print-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20 gap-4">

            {/* Logo */}
            <div className="flex-shrink-0 flex items-center">
              <a href="/" className="text-2xl font-bold text-primary-600 font-prompt tracking-tight">
                FreshFood<span className="text-secondary-500">Market</span>
              </a>
            </div>

            {/* Global Search (Desktop) */}
            <div className="hidden md:flex flex-1 max-w-2xl mx-8">
              <div className="relative w-full">
                <input
                  type="text"
                  placeholder="ค้นหาสินค้า (เช่น อกไก่ลอกหนัง, หมูสามชั้น)"
                  className="w-full pl-10 pr-4 py-2.5 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-gray-50 hover:bg-white transition-colors"
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                </div>
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center space-x-4 md:space-x-6">

              {/* Admin/Ops/Driver Dashboard Link */}
              {isLoggedIn && (role === 'ADMIN' || role === 'OPS' || role === 'DRIVER') && (
                <Link
                  href={role === 'ADMIN' ? '/admin' : '/ops'}
                  className="hidden md:flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors text-gray-700"
                >
                  <span>{role === 'ADMIN' ? '⚙️' : role === 'DRIVER' ? '🚚' : '📋'}</span>
                  <span>หลังบ้าน</span>
                </Link>
              )}

              {/* User Icon / Login Button */}
              {isLoggedIn ? (
                <Link href="/profile" className="flex items-center gap-2 text-gray-500 hover:text-primary-600 transition-colors">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold uppercase ${role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                    role === 'OPS' ? 'bg-blue-100 text-blue-700' :
                      'bg-primary-100 text-primary-700'
                    }`}>
                    {session?.user?.email?.charAt(0) || 'U'}
                  </div>
                  <span className="hidden md:block text-sm font-medium text-gray-700">{session?.user?.name?.split(' ')[0]}</span>
                </Link>
              ) : (
                <Link href="/login" className="flex items-center gap-1.5 text-gray-500 hover:text-primary-600 transition-colors">
                  <ArrowRightOnRectangleIcon className="h-6 w-6" />
                  <span className="hidden md:block text-sm font-medium">เข้าสู่ระบบ</span>
                </Link>
              )}

              <button
                onClick={() => setIsCartOpen(true)}
                className="text-gray-500 hover:text-primary-600 relative transition-colors"
              >
                <span className="sr-only">ตะกร้าสินค้า</span>
                <ShoppingCartIcon className="h-6 w-6" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-accent-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>

          </div>

          {/* Global Search (Mobile) */}
          <div className="md:hidden pb-3">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="ค้นหาสินค้า..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-gray-50"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 print:p-0 print:m-0">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-auto print:hidden d-print-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-gray-400">
          <p>&copy; 2024 FreshFood Market. All rights reserved.</p>
          <p className="mt-2 text-xs">ภาพสินค้าใช้เพื่อประกอบการโฆษณาเท่านั้น รูปร่างจริงอาจแตกต่างกันเนื่องจากเป็นสินค้าสด</p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 z-40 pb-safe print:hidden d-print-none">
        <div className="flex justify-around items-center h-16">
          <Link href="/" className="flex flex-col items-center justify-center w-full h-full text-primary-600">
            <svg className="w-6 h-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span className="text-[10px] font-medium font-prompt">หน้าแรก</span>
          </Link>
          <Link href="/search" className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-gray-900">
            <MagnifyingGlassIcon className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-medium font-prompt">ค้นหา</span>
          </Link>
          <button onClick={() => setIsCartOpen(true)} className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-gray-900 relative">
            <ShoppingCartIcon className="w-6 h-6 mb-1" />
            {totalItems > 0 && <span className="absolute top-1 right-5 bg-accent-500 text-white text-[9px] font-bold rounded-full h-4 w-4 flex items-center justify-center">{totalItems}</span>}
            <span className="text-[10px] font-medium font-prompt">ตะกร้า</span>
          </button>
          {isLoggedIn ? (
            <Link href="/profile" className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-gray-900">
              <div className={`w-6 h-6 mb-1 rounded-full flex items-center justify-center text-[9px] font-bold uppercase ${role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                role === 'OPS' ? 'bg-blue-100 text-blue-700' :
                  'bg-primary-100 text-primary-700'
                }`}>
                {session?.user?.email?.charAt(0) || 'U'}
              </div>
              <span className="text-[10px] font-medium font-prompt">ฉัน</span>
            </Link>
          ) : (
            <Link href="/login" className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-gray-900">
              <ArrowRightOnRectangleIcon className="w-6 h-6 mb-1" />
              <span className="text-[10px] font-medium font-prompt">เข้าสู่ระบบ</span>
            </Link>
          )}
        </div>
      </nav>

      {/* Cart Drawer */}
      <CartDrawer isOpen={isCartOpen} setIsOpen={setIsCartOpen} />
    </div>
  );
}
