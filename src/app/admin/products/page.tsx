'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { 
    PlusIcon, 
    PencilIcon, 
    TrashIcon, 
    PhotoIcon, 
    CubeIcon, 
    TagIcon, 
    ExclamationTriangleIcon,
    Bars3Icon,
    MagnifyingGlassIcon,
    QrCodeIcon,
    CameraIcon,
    XMarkIcon
} from '@heroicons/react/24/outline';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Html5QrcodeScanner } from 'html5-qrcode';

interface Category {
    id: number;
    name: string;
    slug: string;
    emoji: string | null;
}

interface Product {
    id: number;
    name: string;
    sku: string;
    category_id: number;
    base_price: number;
    wholesale_price: number | null;
    sale_type: string;
    is_frozen: boolean;
    image: string | null;
    category: Category;
    inventory: { quantity: number }[];
}

export default function AdminProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [editModal, setEditModal] = useState<Product | null>(null);
    const [isNew, setIsNew] = useState(false);
    const [form, setForm] = useState({ name: '', sku: '', category_id: 0, base_price: 0, wholesale_price: null as number | null, sale_type: 'per_weight', is_frozen: false, image: '', stock: '' });
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const skuRef = useRef<HTMLInputElement>(null);
    const [dialog, setDialog] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => { } });
    const [searchTerm, setSearchTerm] = useState('');
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    
    // Scanner handling
    const scannerRef = useRef<string>('');
    const lastScanTime = useRef<number>(0);

    const fetchProducts = () => {
        fetch('/api/admin/products')
            .then(res => res.json())
            .then(data => { setProducts(data); setLoading(false); })
            .catch(() => setLoading(false));
    };

    const fetchCategories = () => {
        fetch('/api/admin/categories')
            .then(res => res.json())
            .then(data => setCategories(data))
            .catch(() => { });
    };

    const processScan = useCallback((sku: string) => {
        const found = products.find(p => p.sku === sku);
        if (found) {
            openEdit(found);
        } else {
            setForm({ 
                name: '', 
                sku, 
                category_id: categories[0]?.id || 0, 
                base_price: 0, 
                wholesale_price: null, 
                sale_type: 'per_weight', 
                is_frozen: false, 
                image: '', 
                stock: '' 
            });
            setIsNew(true);
            setEditModal({} as Product);
            setTimeout(() => skuRef.current?.focus(), 100);
        }
    }, [products, categories]);

    useEffect(() => { 
        fetchProducts(); 
        fetchCategories(); 
    }, []);

    useEffect(() => {
        // Global Barcode Listener
        const handleKeyDown = (e: KeyboardEvent) => {
            const currentTime = Date.now();
            
            // Check if input is fast (barcode scanner)
            if (currentTime - lastScanTime.current > 100) {
                scannerRef.current = '';
            }
            
            if (e.key === 'Enter') {
                if (scannerRef.current.length > 2) {
                    processScan(scannerRef.current);
                    scannerRef.current = '';
                    e.preventDefault();
                }
            } else if (e.key.length === 1) {
                scannerRef.current += e.key;
            }
            
            lastScanTime.current = currentTime;
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [processScan]);

    const openNew = () => {
        setForm({ name: '', sku: '', category_id: categories[0]?.id || 0, base_price: 0, wholesale_price: null, sale_type: 'per_weight', is_frozen: false, image: '', stock: '' });
        setIsNew(true);
        setEditModal({} as Product);
        setTimeout(() => skuRef.current?.focus(), 100);
    };

    const openEdit = (p: Product) => {
        setForm({ name: p.name, sku: p.sku, category_id: p.category_id, base_price: p.base_price, wholesale_price: p.wholesale_price ?? null, sale_type: p.sale_type, is_frozen: p.is_frozen, image: p.image || '', stock: '' });
        setIsNew(false);
        setEditModal(p);
        setTimeout(() => skuRef.current?.focus(), 100);
    };

    // Camera Scanner Logic
    useEffect(() => {
        if (isCameraOpen) {
            const scanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: { width: 250, height: 250 } }, false);
            scanner.render((text) => {
                processScan(text);
                setIsCameraOpen(false);
                scanner.clear();
            }, () => {});
            return () => { scanner.clear(); };
        }
    }, [isCameraOpen, processScan]);

    const handleUpload = async (file: File) => {
        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await fetch('/api/upload', { method: 'POST', body: formData });
            const data = await res.json();
            if (data.url) {
                setForm(f => ({ ...f, image: data.url }));
            }
        } catch { /* ignore */ }
        setUploading(false);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleUpload(file);
    };

    const handleSave = async () => {
        const method = isNew ? 'POST' : 'PUT';
        const body = isNew ? form : { ...form, id: editModal!.id };
        await fetch('/api/admin/products', {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        setEditModal(null);
        fetchProducts();
    };

    const handleDelete = (id: number) => {
        const product = products.find(p => p.id === id);
        setDialog({
            open: true,
            title: 'ลบสินค้า',
            message: `ต้องการลบ "${product?.name || ''}" ใช่หรือไม่?`,
            onConfirm: async () => {
                await fetch('/api/admin/products', {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id }),
                });
                setDialog(d => ({ ...d, open: false }));
                fetchProducts();
            },
        });
    };

    const isImageUrl = (str: string) => str.startsWith('/') || str.startsWith('http');

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 font-prompt">📦 จัดการสินค้า</h1>
                    <p className="text-sm text-gray-400 font-prompt">ยิงบาร์โค้ดเพื่อค้นหาหรือเพิ่มสินค้าใหม่ได้ทันที</p>
                </div>
                <div className="flex gap-2">
                    <div className="relative flex-1 md:w-64">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="ค้นหาชื่อหรือ SKU..."
                            className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 text-sm font-prompt transition-all"
                        />
                    </div>
                    <button 
                        onClick={() => setIsCameraOpen(true)}
                        className="p-2 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 flex items-center justify-center transition-colors"
                        title="สแกนด้วยกล้อง"
                    >
                        <CameraIcon className="w-5 h-5" />
                    </button>
                    <button onClick={openNew} className="flex items-center gap-2 bg-primary-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-primary-700 transition-colors shadow-lg shadow-primary-100 whitespace-nowrap">
                        <PlusIcon className="w-5 h-5" /> เพิ่มสินค้า
                    </button>
                </div>
            </div>

            {/* Stats Overview */}
            {!loading && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 flex items-center gap-4 hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                            <CubeIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">จำนวนประเภทสินค้า</p>
                            <p className="text-2xl font-bold text-gray-900">{products.length} <span className="text-sm font-normal text-gray-400">รายการ</span></p>
                        </div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 flex items-center gap-4 hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600">
                            <TagIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">สต็อกรวมทั้งหมด</p>
                            <p className="text-2xl font-bold text-gray-900">
                                {products.reduce((acc, p) => acc + (p.inventory?.reduce((sum, inv) => sum + inv.quantity, 0) || 0), 0).toLocaleString()}
                                <span className="text-sm font-normal text-gray-400 ml-1">หน่วย</span>
                            </p>
                        </div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 flex items-center gap-4 hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600">
                            <ExclamationTriangleIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">สินค้าสต็อกต่ำ (≤ 5)</p>
                            <p className="text-2xl font-bold text-orange-600">
                                {products.filter(p => (p.inventory?.reduce((sum, inv) => sum + inv.quantity, 0) || 0) <= 5).length}
                                <span className="text-sm font-normal text-gray-400 ml-1">รายการ</span>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {loading ? (
                <div className="text-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto"></div></div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr className="text-xs uppercase text-gray-500 tracking-wider">
                                    <th className="p-4">สินค้า</th>
                                    <th className="p-4">SKU</th>
                                    <th className="p-4">หมวดหมู่</th>
                                    <th className="p-4 text-right">ราคา/กก.</th>
                                    <th className="p-4 text-right">ราคาส่ง</th>
                                    <th className="p-4 text-right">สต็อก</th>
                                    <th className="p-4 text-center">ประเภท</th>
                                    <th className="p-4 text-center">จัดการ</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {products
                                    .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.sku.toLowerCase().includes(searchTerm.toLowerCase()))
                                    .map(p => (
                                    <tr key={p.id} className="hover:bg-gray-50">
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                {p.image && isImageUrl(p.image) ? (
                                                    <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-gray-200" />
                                                ) : (
                                                    <span className="text-2xl w-10 h-10 flex items-center justify-center">{p.image || '📦'}</span>
                                                )}
                                                <span className="font-medium text-gray-900">{p.name}</span>
                                            </div>
                                        </td>
                                        <td className="p-4 text-gray-500 font-mono text-sm">{p.sku}</td>
                                        <td className="p-4 text-sm">{p.category ? `${p.category.emoji || ''} ${p.category.name}` : '-'}</td>
                                        <td className="p-4 text-right font-bold text-gray-900">฿{p.base_price}</td>
                                        <td className="p-4 text-right font-bold text-gray-900">
                                            {p.wholesale_price != null ? `฿${p.wholesale_price}` : <span className="text-gray-300">-</span>}
                                        </td>
                                        <td className="p-4 text-right">
                                            {(() => {
                                                const total = p.inventory?.reduce((acc, inv) => acc + inv.quantity, 0) || 0;
                                                let unit = p.sale_type === 'per_weight' ? 'กก.' : 'ชิ้น';
                                                if (p.is_frozen) unit = 'แพ็ค';
                                                
                                                return (
                                                    <span className={`font-bold ${total <= 5 ? 'text-red-600' : 'text-gray-900'}`}>
                                                        {total.toLocaleString()} {unit}
                                                    </span>
                                                );
                                            })()}
                                        </td>
                                        <td className="p-4 text-center">
                                            {(() => {
                                                if (p.is_frozen) {
                                                    return (
                                                        <span className="text-xs font-bold px-2 py-1 rounded-full bg-blue-100 text-blue-700 whitespace-nowrap">
                                                            ❄️ แช่แข็ง
                                                        </span>
                                                    );
                                                }
                                                const freshCategories = ['chicken', 'pork', 'seafood', 'beef', 'vegetables'];
                                                if (freshCategories.includes(p.category?.slug)) {
                                                    return (
                                                        <span className="text-xs font-bold px-2 py-1 rounded-full bg-green-100 text-green-700 whitespace-nowrap">
                                                            🌿 สด
                                                        </span>
                                                    );
                                                }
                                                return (
                                                    <span className="text-xs font-bold px-2 py-1 rounded-full bg-gray-100 text-gray-700 whitespace-nowrap">
                                                        📦 ทั่วไป
                                                    </span>
                                                );
                                            })()}
                                        </td>
                                        <td className="p-4 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <button onClick={() => openEdit(p)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"><PencilIcon className="w-4 h-4" /></button>
                                                <button onClick={() => handleDelete(p.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><TrashIcon className="w-4 h-4" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Edit/New Modal */}
            {editModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] overflow-y-auto">
                        <div className="bg-gray-50 border-b border-gray-200 p-5">
                            <h3 className="text-lg font-bold text-gray-900 font-prompt">{isNew ? '➕ เพิ่มสินค้าใหม่' : '✏️ แก้ไขสินค้า'}</h3>
                        </div>
                        <div className="p-5 space-y-4">
                            {/* Image Upload */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">📸 รูปสินค้า</label>
                                <div className="flex items-start gap-4">
                                    {/* Preview */}
                                    <div className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                                        {form.image && isImageUrl(form.image) ? (
                                            <img src={form.image} alt="preview" className="w-full h-full object-cover" />
                                        ) : form.image ? (
                                            <span className="text-4xl">{form.image}</span>
                                        ) : (
                                            <PhotoIcon className="w-8 h-8 text-gray-300" />
                                        )}
                                    </div>
                                    <div className="flex-1 space-y-2">
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={uploading}
                                            className="w-full py-2.5 bg-blue-50 text-blue-700 font-bold rounded-xl hover:bg-blue-100 transition-colors text-sm border border-blue-200"
                                        >
                                            {uploading ? '⏳ กำลังอัปโหลด...' : '📤 อัปโหลดรูป'}
                                        </button>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />
                                        <p className="text-[11px] text-gray-400">หรือใส่ Emoji แทนได้:</p>
                                        <input
                                            value={isImageUrl(form.image) ? '' : form.image}
                                            onChange={e => setForm(f => ({ ...f, image: e.target.value }))}
                                            placeholder="🍗"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-center text-xl"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">ชื่อสินค้า</label>
                                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">SKU / บาร์โค้ด</label>
                                    <div className="relative">
                                        <input 
                                            ref={skuRef}
                                            value={form.sku} 
                                            onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} 
                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 font-mono" 
                                        />
                                        <QrCodeIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">ราคา/กก.</label>
                                    <input type="number" value={form.base_price} onChange={e => setForm(f => ({ ...f, base_price: Number(e.target.value) }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">ราคาขายส่ง (ถ้ามี)</label>
                                <input
                                    type="number"
                                    value={form.wholesale_price ?? ''}
                                    onChange={e => {
                                        const raw = e.target.value;
                                        setForm(f => ({ ...f, wholesale_price: raw === '' ? null : Number(raw) }));
                                    }}
                                    placeholder="ปล่อยว่าง = ใช้ราคาปลีก"
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500"
                                />
                                <p className="text-[11px] text-gray-400 mt-1">ระบบจะใช้ราคานี้เมื่อผู้ใช้เป็นประเภท business</p>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">หมวดหมู่</label>
                                <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: Number(e.target.value) }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500">
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.emoji || ''} {c.name}</option>)}
                                </select>
                            </div>
                             <label className="flex items-center gap-3 cursor-pointer">
                                <input type="checkbox" checked={form.is_frozen} onChange={e => setForm(f => ({ ...f, is_frozen: e.target.checked }))} className="w-5 h-5 rounded border-gray-300 text-blue-600" />
                                <span className="font-medium text-gray-700">❄️ สินค้าแช่แข็ง</span>
                            </label>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">📦 {isNew ? 'จำนวนสต็อกเริ่มต้น' : 'เติมสต็อกเพิ่ม'}</label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        value={form.stock}
                                        onChange={e => setForm(f => ({ ...f, stock: e.target.value }))}
                                        placeholder={isNew ? "ระบุจำนวน" : "ระบุจำนวนที่เติมเพิ่ม"}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500"
                                    />
                                    <span className="text-sm text-gray-500 whitespace-nowrap">
                                        {form.is_frozen ? 'แพ็ค' : (form.sale_type === 'per_weight' ? 'กก.' : 'ชิ้น')}
                                    </span>
                                </div>
                                {!isNew && <p className="text-[11px] text-primary-600 mt-1">* ระบุเพื่อเพิ่มจำนวนเข้าไปในสต็อกที่มีอยู่</p>}
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button onClick={() => setEditModal(null)} className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200">ยกเลิก</button>
                                <button onClick={handleSave} className="flex-1 py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 shadow-lg">💾 บันทึก</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Camera Scanner Modal */}
            {isCameraOpen && (
                <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
                    <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl relative">
                        <div id="reader" className="w-full h-full"></div>
                        <button 
                            onClick={() => setIsCameraOpen(false)}
                            className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-md text-white rounded-full hover:bg-white/40 z-10"
                        >
                            <XMarkIcon className="w-6 h-6" />
                        </button>
                        <div className="p-6 text-center space-y-2">
                            <p className="font-bold text-gray-900">วางบาร์โค้ดให้ตรงกรอบ</p>
                            <p className="text-xs text-gray-400">ระบบจะค้นหาหรือพาไปหน้าเพิ่มสินค้าให้อัตโนมัติ</p>
                        </div>
                    </div>
                </div>
            )}
            <ConfirmDialog
                open={dialog.open}
                title={dialog.title}
                message={dialog.message}
                variant="danger"
                onConfirm={dialog.onConfirm}
                onCancel={() => setDialog(d => ({ ...d, open: false }))}
            />
        </div>
    );
}
