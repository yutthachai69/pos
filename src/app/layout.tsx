import type { Metadata, Viewport } from "next";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import { CartProvider } from "@/context/CartContext";

export const viewport: Viewport = {
  themeColor: "#16a34a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1, // Prevents auto-zoom on iOS inputs
};

export const metadata: Metadata = {
  title: "FreshFood Market - อาหารสดส่งตรงถึงบ้าน",
  description: "แพลตฟอร์มสั่งซื้อเนื้อสัตว์ อาหารทะเลสดใหม่ มีคุณภาพ พร้อมส่งทุกวัน",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FreshFood",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className="antialiased font-kanit">
        <AuthProvider>
          <CartProvider>{children}</CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
