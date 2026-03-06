'use client';
import { signIn, getSession } from "next-auth/react";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginPage() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl');
    const urlError = searchParams.get('error');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        const res = await signIn("credentials", {
            redirect: false,
            username,
            password,
        });

        setLoading(false);

        if (res?.error) {
            setError("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
        } else {
            if (callbackUrl) {
                router.push(callbackUrl);
            } else {
                const session = await getSession();
                const role = session?.user?.role;
                if (role === 'ADMIN') {
                    router.push('/admin');
                } else if (role === 'OPS') {
                    router.push('/ops');
                } else {
                    router.push('/');
                }
            }
            router.refresh();
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center px-4 sm:px-6 lg:px-8 pb-20">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900 font-prompt">
                    ยินดีต้อนรับสู่ <span className="text-primary-600">FreshFood</span>
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    เข้าสู่ระบบเพื่อเริ่มสั่งซื้ออาหารสดคุณภาพ
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow-sm sm:rounded-2xl sm:px-10 border border-gray-100">

                    {(error || urlError) && (
                        <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center border border-red-100">
                            {error || (urlError === 'AccessDenied' ? 'คุณไม่มีสิทธิ์เข้าถึงหน้านี้' : 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ')}
                        </div>
                    )}

                    <form className="space-y-6" onSubmit={handleSubmit}>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                ชื่อผู้ใช้ (Username)
                            </label>
                            <div className="mt-1">
                                <input
                                    type="text"
                                    required
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="block w-full appearance-none rounded-xl border border-gray-300 px-3 py-3 placeholder-gray-400 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm bg-gray-50 focus:bg-white transition-colors"
                                    placeholder="เช่น aom, somchai"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                รหัสผ่าน (Password)
                            </label>
                            <div className="mt-1">
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full appearance-none rounded-xl border border-gray-300 px-3 py-3 placeholder-gray-400 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm bg-gray-50 focus:bg-white transition-colors"
                                    placeholder="••••••••"
                                />
                            </div>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full justify-center rounded-xl border border-transparent bg-primary-600 py-3.5 px-4 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:bg-gray-400 transition-colors"
                            >
                                {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
                            </button>
                        </div>
                    </form>

                    <div className="mt-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-300" />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="bg-white px-2 text-gray-500">Demo Accounts</span>
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-1 gap-2 text-xs text-gray-500 text-center">
                            <p>👑 Admin: <strong>admin</strong> / password123</p>
                            <p>🔧 Ops: <strong>ops</strong> / password123</p>
                            <p>🛒 Customer: <strong>customer</strong> / password123</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
