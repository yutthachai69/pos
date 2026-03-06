import Image from 'next/image';
import Link from 'next/link';
import { InformationCircleIcon, ExclamationTriangleIcon, ChatBubbleLeftEllipsisIcon } from '@heroicons/react/24/outline';

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    // Mock data for a single product
    const product = {
        id: id,
        name: 'อกไก่ลอกหนัง สด (CP)',
        price: 85,
        unit: 'กก.',
        isFrozen: false,
        image: '🍗',
        origin: 'ฟาร์มปิดระบบ EVAP, นครปฐม',
        storageInfo: 'เก็บในตู้เย็นช่องธรรมดาได้ 3-5 วัน / แช่แข็ง (Freezer) ได้ 1-3 เดือน',
        description: 'อกไก่ลอกหนัง ไร้กระดูก เนื้อแน่น โปรตีนสูง เหมาะสำหรับมื้อสุขภาพหรือคุมน้ำหนัก'
    };

    return (
        <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

            {/* Breadcrumb */}
            <nav className="p-4 text-sm text-gray-500 border-b border-gray-100">
                <ol className="flex items-center space-x-2">
                    <li><Link href="/" className="hover:text-primary-600">หน้าหลัก</Link></li>
                    <li><span>/</span></li>
                    <li><Link href="/category/chicken" className="hover:text-primary-600">เนื้อไก่</Link></li>
                    <li><span>/</span></li>
                    <li className="text-gray-900 font-medium truncate">{product.name}</li>
                </ol>
            </nav>

            <div className="flex flex-col md:flex-row">

                {/* Product Image Gallery */}
                <div className="w-full md:w-1/2 bg-gray-50 p-8 flex items-center justify-center min-h-[400px]">
                    <div className="text-[12rem] hover:scale-105 transition-transform duration-500">
                        {product.image}
                    </div>
                    <div className="absolute top-20 left-6 z-10 flex flex-col gap-2">
                        {!product.isFrozen && (
                            <span className="bg-primary-100 text-primary-700 text-sm font-bold px-3 py-1.5 rounded-md shadow-sm border border-primary-200 flex items-center gap-1">
                                🌿 สินค้าของสด (Chilled)
                            </span>
                        )}
                    </div>
                </div>

                {/* Product Info & Actions */}
                <div className="w-full md:w-1/2 p-6 md:p-10 flex flex-col">

                    <h1 className="text-3xl font-bold text-gray-900 font-prompt mb-2">{product.name}</h1>
                    <p className="text-gray-600 mb-6">{product.description}</p>

                    <div className="bg-primary-50 rounded-xl p-5 mb-6 border border-primary-100">
                        <div className="flex items-end gap-3 mb-1">
                            <span className="text-4xl font-bold text-primary-700">฿{product.price}</span>
                            <span className="text-gray-600 text-lg pb-1">/ {product.unit}</span>
                        </div>
                        <p className="text-sm text-primary-800/80 flex items-center gap-1">
                            <InformationCircleIcon className="h-4 w-4" />
                            ราคานี้คือราคาประเมิน จะมีการปรับตามน้ำหนักจริง +/- ไม่เกิน 10%
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="border border-gray-200 rounded-lg p-3">
                            <span className="block text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">ที่มา (Origin)</span>
                            <span className="text-sm font-medium text-gray-900">{product.origin}</span>
                        </div>
                        <div className="border border-gray-200 rounded-lg p-3">
                            <span className="block text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">การเก็บรักษา</span>
                            <span className="text-sm font-medium text-gray-900 line-clamp-2" title={product.storageInfo}>{product.storageInfo}</span>
                        </div>
                    </div>

                    <div className="mt-auto space-y-6">

                        {/* Custom Notes from Concept */}
                        <div>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-800 mb-2 cursor-pointer transition-colors hover:text-primary-600">
                                <ChatBubbleLeftEllipsisIcon className="h-5 w-5" />
                                Note พิเศษถึงคนเตรียมของ (ถ้ามี)
                            </label>
                            <textarea
                                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none bg-gray-50 focus:bg-white transition-colors"
                                rows={2}
                                placeholder="เช่น ขอชิ้นมันน้อยๆ, ขอชิ้นเล็กๆ หน่อยครับ..."
                            ></textarea>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex items-center justify-between border border-gray-300 rounded-xl p-2 bg-white w-32 shadow-sm">
                                <button className="w-10 h-10 flex items-center justify-center text-gray-500 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors font-bold text-xl">-</button>
                                <span className="font-bold text-gray-900 text-lg">1</span>
                                <button className="w-10 h-10 flex items-center justify-center text-gray-500 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors font-bold text-xl">+</button>
                            </div>
                            <button className="flex-1 bg-primary-600 text-white hover:bg-primary-700 font-bold py-4 rounded-xl transition-all shadow-md hover:shadow-lg transform active:scale-95 text-lg">
                                เพิ่มลงตะกร้า (แพ็ค)
                            </button>
                        </div>
                    </div>

                </div>
            </div>
            {/* Important Notice Warning */}
            <div className="bg-yellow-50 border-t border-yellow-200 p-4 md:p-6 flex items-start gap-4">
                <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-yellow-800">
                    <strong className="block mb-1 font-bold text-yellow-900">เงื่อนไขการรับประกันอาหารสด</strong>
                    <p>เนื่องจากเป็นสินค้าสดชำรุดง่าย หากพบปัญหาคุณภาพสินค้า (เช่น มีกลิ่นเหม็น หรือสีผิดปกติ) กรุณาแจ้งกลับพร้อมรูปถ่ายภายใน <strong>2 ชั่วโมง</strong> หลังได้รับสินค้า ทางเรายินดีเคลมหรือคืนเงินเต็มจำนวนครับ</p>
                </div>
            </div>

        </div>
    );
}
