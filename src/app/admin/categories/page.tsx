'use client';

import { useEffect, useState } from 'react';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import ConfirmDialog from '@/components/ConfirmDialog';

interface Category {
    id: number;
    name: string;
    slug: string;
    emoji: string | null;
    sort_order: number;
    _count: { products: number };
}

export default function AdminCategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [editModal, setEditModal] = useState<Category | null>(null);
    const [isNew, setIsNew] = useState(false);
    const [form, setForm] = useState({ name: '', slug: '', emoji: '', sort_order: 0 });
    const [errorMsg, setErrorMsg] = useState('');
    const [dialog, setDialog] = useState<{ open: boolean; title: string; message: string; variant: 'danger' | 'warning' | 'info'; showCancel: boolean; onConfirm: () => void }>({ open: false, title: '', message: '', variant: 'danger', showCancel: true, onConfirm: () => { } });

    const fetchCategories = () => {
        fetch('/api/admin/categories')
            .then(res => res.json())
            .then(data => { setCategories(data); setLoading(false); })
            .catch(() => setLoading(false));
    };

    useEffect(() => { fetchCategories(); }, []);

    const openNew = () => {
        setForm({ name: '', slug: '', emoji: '📦', sort_order: categories.length + 1 });
        setIsNew(true);
        setErrorMsg('');
        setEditModal({} as Category);
    };

    const openEdit = (c: Category) => {
        setForm({ name: c.name, slug: c.slug, emoji: c.emoji || '', sort_order: c.sort_order });
        setIsNew(false);
        setErrorMsg('');
        setEditModal(c);
    };

    const autoSlug = (name: string) => {
        setForm(f => ({ ...f, name, slug: f.slug || name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') }));
    };

    const handleSave = async () => {
        if (!form.name || !form.slug) { setErrorMsg('กรุณากรอกชื่อและ Slug'); return; }
        const method = isNew ? 'POST' : 'PUT';
        const body = isNew ? form : { ...form, id: editModal!.id };
        const res = await fetch('/api/admin/categories', {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (!res.ok) {
            const data = await res.json();
            setErrorMsg(data.error || 'เกิดข้อผิดพลาด');
            return;
        }
        setEditModal(null);
        fetchCategories();
    };

    const handleDelete = (cat: Category) => {
        if (cat._count.products > 0) {
            setDialog({
                open: true,
                title: 'ลบไม่ได้!',
                message: `หมวด "${cat.name}" มีสินค้าอยู่ ${cat._count.products} รายการ\nต้องย้ายสินค้าออกก่อนถึงจะลบได้`,
                variant: 'warning',
                showCancel: false,
                onConfirm: () => setDialog(d => ({ ...d, open: false })),
            });
            return;
        }
        setDialog({
            open: true,
            title: 'ลบหมวดหมู่',
            message: `ต้องการลบหมวดหมู่ "${cat.name}" ใช่หรือไม่?`,
            variant: 'danger',
            showCancel: true,
            onConfirm: async () => {
                await fetch('/api/admin/categories', {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: cat.id }),
                });
                setDialog(d => ({ ...d, open: false }));
                fetchCategories();
            },
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900 font-prompt">🏷️ จัดการหมวดหมู่</h1>
                <button onClick={openNew} className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2.5 rounded-xl font-bold hover:bg-primary-700 transition-colors shadow-sm">
                    <PlusIcon className="w-5 h-5" /> เพิ่มหมวดหมู่
                </button>
            </div>

            {loading ? (
                <div className="text-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto"></div></div>
            ) : categories.length === 0 ? (
                <div className="text-center py-16 text-gray-400 text-lg">ยังไม่มีหมวดหมู่ กด + เพิ่มหมวดหมู่</div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.map(cat => (
                        <div key={cat.id} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <span className="text-3xl">{cat.emoji || '📁'}</span>
                                    <div>
                                        <h3 className="font-bold text-gray-900">{cat.name}</h3>
                                        <p className="text-xs text-gray-400 font-mono">/{cat.slug}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => openEdit(cat)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                                        <PencilIcon className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(cat)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                                        <TrashIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between text-sm">
                                <span className="text-gray-500">สินค้า</span>
                                <span className="font-bold text-primary-600">{cat._count.products} รายการ</span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-xs text-gray-400">
                                <span>ลำดับ</span>
                                <span>#{cat.sort_order}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Edit/New Modal */}
            {editModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="bg-gray-50 border-b border-gray-200 p-5">
                            <h3 className="text-lg font-bold text-gray-900 font-prompt">{isNew ? '➕ เพิ่มหมวดหมู่ใหม่' : '✏️ แก้ไขหมวดหมู่'}</h3>
                        </div>
                        <div className="p-5 space-y-4">
                            {errorMsg && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center border border-red-100">{errorMsg}</div>}
                            <div className="grid grid-cols-[1fr_auto] gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">ชื่อหมวดหมู่</label>
                                    <input value={form.name} onChange={e => { autoSlug(e.target.value); setForm(f => ({ ...f, name: e.target.value })); }} placeholder="เช่น เนื้อไก่" className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Emoji</label>
                                    <input value={form.emoji} onChange={e => setForm(f => ({ ...f, emoji: e.target.value }))} placeholder="🐓" className="w-20 px-3 py-2.5 border border-gray-300 rounded-xl text-center text-2xl" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Slug (URL)</label>
                                    <input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="chicken" className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 font-mono text-sm" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">ลำดับ</label>
                                    <input type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: Number(e.target.value) }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500" />
                                </div>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button onClick={() => setEditModal(null)} className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200">ยกเลิก</button>
                                <button onClick={handleSave} className="flex-1 py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 shadow-lg">💾 บันทึก</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Dialog */}
            <ConfirmDialog
                open={dialog.open}
                title={dialog.title}
                message={dialog.message}
                variant={dialog.variant}
                showCancel={dialog.showCancel}
                onConfirm={dialog.onConfirm}
                onCancel={() => setDialog(d => ({ ...d, open: false }))}
            />
        </div>
    );
}
