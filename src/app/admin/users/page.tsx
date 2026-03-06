'use client';

import { useEffect, useState } from 'react';
import { PlusIcon, PencilIcon } from '@heroicons/react/24/outline';

interface User {
    id: number;
    name: string;
    username: string;
    role: string;
    type: string;
}

const roles = [
    { value: 'ADMIN', label: '👑 Admin', style: 'bg-purple-100 text-purple-700' },
    { value: 'OPS', label: '🔧 พนักงาน', style: 'bg-blue-100 text-blue-700' },
    { value: 'DRIVER', label: '🚚 คนขับ', style: 'bg-purple-100 text-purple-700' },
    { value: 'CUSTOMER', label: '🛒 ลูกค้า', style: 'bg-green-100 text-green-700' },
];

export default function AdminUsersPage() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [editModal, setEditModal] = useState<User | null>(null);
    const [isNew, setIsNew] = useState(false);
    const [form, setForm] = useState({ name: '', username: '', password: '', role: 'CUSTOMER', type: 'retail' as 'retail' | 'business' });
    const [saving, setSaving] = useState(false);

    const fetchUsers = () => {
        fetch('/api/admin/users')
            .then(res => res.json())
            .then(data => { setUsers(data); setLoading(false); })
            .catch(() => setLoading(false));
    };

    useEffect(() => { fetchUsers(); }, []);

    const openNew = () => {
        setForm({ name: '', username: '', password: 'password123', role: 'CUSTOMER', type: 'retail' });
        setIsNew(true);
        setEditModal({} as User);
    };

    const openEdit = (u: User) => {
        setForm({ name: u.name, username: u.username, password: '', role: u.role, type: u.type });
        setIsNew(false);
        setEditModal(u);
    };

    const handleSave = async () => {
        setSaving(true);
        const method = isNew ? 'POST' : 'PUT';
        const body = isNew ? form : { ...form, id: editModal!.id };
        await fetch('/api/admin/users', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        setEditModal(null);
        setSaving(false);
        fetchUsers();
    };

    const roleInfo = (role: string) => roles.find(r => r.value === role) || roles.find(r => r.value === 'CUSTOMER')!;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900 font-prompt">👥 จัดการผู้ใช้</h1>
                <button onClick={openNew} className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2.5 rounded-xl font-bold hover:bg-primary-700 transition-colors shadow-sm">
                    <PlusIcon className="w-5 h-5" /> เพิ่มผู้ใช้
                </button>
            </div>

            {loading ? (
                <div className="text-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto"></div></div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr className="text-xs uppercase text-gray-500 tracking-wider">
                                    <th className="p-4">ID</th>
                                    <th className="p-4">ชื่อ</th>
                                    <th className="p-4">Username</th>
                                    <th className="p-4 text-center">บทบาท</th>
                                    <th className="p-4">ประเภท</th>
                                    <th className="p-4 text-center">จัดการ</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {users.map(user => {
                                    const r = roleInfo(user.role);
                                    return (
                                        <tr key={user.id} className="hover:bg-gray-50">
                                            <td className="p-4 text-gray-400 font-mono text-sm">#{user.id}</td>
                                            <td className="p-4 font-medium text-gray-900">{user.name}</td>
                                            <td className="p-4 text-sm text-gray-500 font-mono">@{user.username}</td>
                                            <td className="p-4 text-center">
                                                <span className={`text-xs font-bold px-3 py-1 rounded-full ${r.style}`}>{r.label}</span>
                                            </td>
                                            <td className="p-4 text-sm text-gray-500 capitalize">{user.type}</td>
                                            <td className="p-4 text-center">
                                                <button onClick={() => openEdit(user)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                                                    <PencilIcon className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Edit/New Modal */}
            {editModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="bg-gray-50 border-b border-gray-200 p-5">
                            <h3 className="text-lg font-bold text-gray-900 font-prompt">{isNew ? '➕ เพิ่มผู้ใช้ใหม่' : '✏️ แก้ไขผู้ใช้'}</h3>
                        </div>
                        <div className="p-5 space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">ชื่อ</label>
                                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">Username</label>
                                <input type="text" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} placeholder="เช่น aom, somchai" className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">
                                    {isNew ? 'รหัสผ่าน' : 'รหัสผ่านใหม่ (ว่าง = ไม่เปลี่ยน)'}
                                </label>
                                <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder={isNew ? '' : 'ว่างไว้ถ้าไม่ต้องการเปลี่ยน'} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">บทบาท</label>
                                <div className="flex gap-2">
                                    {roles.map(r => (
                                        <button key={r.value} type="button" onClick={() => setForm(f => ({ ...f, role: r.value }))}
                                            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all border-2 ${form.role === r.value ? `${r.style} border-current ring-2 ring-current/20` : 'border-gray-200 text-gray-400 hover:border-gray-300'
                                                }`}>
                                            {r.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">ประเภทลูกค้า (ราคา)</label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setForm(f => ({ ...f, type: 'retail' }))}
                                        className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all border-2 ${form.type === 'retail'
                                                ? 'bg-green-100 text-green-700 border-green-200 ring-2 ring-green-200/40'
                                                : 'border-gray-200 text-gray-400 hover:border-gray-300'
                                            }`}
                                    >
                                        🛒 ปลีก (retail)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setForm(f => ({ ...f, type: 'business' }))}
                                        className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all border-2 ${form.type === 'business'
                                                ? 'bg-blue-100 text-blue-700 border-blue-200 ring-2 ring-blue-200/40'
                                                : 'border-gray-200 text-gray-400 hover:border-gray-300'
                                            }`}
                                    >
                                        🏪 ขายส่ง (business)
                                    </button>
                                </div>
                                <p className="text-[11px] text-gray-400 mt-1">ถ้าเป็น business ระบบจะใช้ `wholesale_price` (ถ้ามี) แทน `base_price`</p>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button onClick={() => setEditModal(null)} className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200">ยกเลิก</button>
                                <button onClick={handleSave} disabled={saving} className="flex-1 py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 shadow-lg disabled:bg-gray-400">
                                    {saving ? '⏳ กำลังบันทึก...' : '💾 บันทึก'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
