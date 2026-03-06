import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding Database...');

    const passwordHash = await bcrypt.hash('password123', 10);

    // === USERS ===
    const users = [
        { name: 'Admin User', username: 'admin', password: passwordHash, role: 'ADMIN', type: 'retail', tier: 'standard' },
        { name: 'Ops Staff', username: 'ops1', password: 'password', role: 'OPS', type: 'retail', tier: 'general' },
        { name: 'Line Ops 1', username: 'ops2', password: 'password', role: 'OPS', type: 'retail', tier: 'general' },
        { name: 'Line Ops 2', username: 'ops3', password: 'password', role: 'OPS', type: 'retail', tier: 'general' },
        { name: 'Driver Somchai', username: 'driver1', password: 'password', role: 'DRIVER', type: 'retail', tier: 'general' },
        { name: 'Driver Mana', username: 'driver2', password: 'password', role: 'DRIVER', type: 'retail', tier: 'general' },
        { name: 'สมศักดิ์ (พนักงานแพ็ค)', username: 'staff3', password: passwordHash, role: 'OPS', type: 'retail', tier: 'standard' },
        { name: 'สมหมาย ใจดี', username: 'customer', password: passwordHash, role: 'CUSTOMER', type: 'retail', tier: 'standard' },
    ];

    for (const user of users) {
        await prisma.user.upsert({ where: { username: user.username }, update: {}, create: user });
    }
    console.log('✓ Users seeded');

    // === CATEGORIES ===
    const categories = [
        { name: 'เนื้อไก่', slug: 'chicken', emoji: '🐓', sort_order: 1 },
        { name: 'เนื้อหมู', slug: 'pork', emoji: '🐖', sort_order: 2 },
        { name: 'อาหารทะเล', slug: 'seafood', emoji: '🦐', sort_order: 3 },
        { name: 'เนื้อวัว', slug: 'beef', emoji: '🐄', sort_order: 4 },
        { name: 'ผักสด', slug: 'vegetables', emoji: '🥬', sort_order: 5 },
        { name: 'ของแช่แข็ง', slug: 'frozen', emoji: '🧊', sort_order: 6 },
        { name: 'เครื่องปรุง', slug: 'sauces', emoji: '🧄', sort_order: 7 },
    ];

    const catMap: Record<string, number> = {};
    for (const cat of categories) {
        const c = await prisma.category.upsert({ where: { slug: cat.slug }, update: {}, create: cat });
        catMap[cat.slug] = c.id;
    }
    console.log('✓ Categories seeded');

    // === PRODUCTS ===
    const products = [
        { name: 'อกไก่ลอกหนัง สด', sku: 'CK-001', category_id: catMap['chicken'], sale_type: 'per_weight', base_price: 85, wholesale_price: 79, is_frozen: false, image: '🐔' },
        { name: 'สะโพกไก่ บ้าน', sku: 'CK-002', category_id: catMap['chicken'], sale_type: 'per_weight', base_price: 75, wholesale_price: 69, is_frozen: false, image: '🍗' },
        { name: 'หมูสามชั้นสไลด์ แช่แข็ง', sku: 'PK-001', category_id: catMap['pork'], sale_type: 'per_weight', base_price: 155, wholesale_price: 145, is_frozen: true, image: '🥩' },
        { name: 'สันคอหมู สด', sku: 'PK-002', category_id: catMap['pork'], sale_type: 'per_weight', base_price: 140, wholesale_price: 130, is_frozen: false, image: '🥓' },
        { name: 'กุ้งขาวไซส์ใหญ่ (30ตัว/กก.)', sku: 'SF-001', category_id: catMap['seafood'], sale_type: 'per_weight', base_price: 290, wholesale_price: 270, is_frozen: false, image: '🦐' },
        { name: 'แซลมอนนอร์เวย์ หั่นชิ้น', sku: 'SF-002', category_id: catMap['seafood'], sale_type: 'per_weight', base_price: 450, wholesale_price: 420, is_frozen: true, image: '🐟' },
        { name: 'เนื้อวัวสเต็ก ริบอาย', sku: 'BF-001', category_id: catMap['beef'], sale_type: 'per_weight', base_price: 590, wholesale_price: 550, is_frozen: true, image: '🥩' },
        { name: 'ผักกาดขาว', sku: 'VG-001', category_id: catMap['vegetables'], sale_type: 'per_pack', base_price: 25, wholesale_price: 22, is_frozen: false, image: '🥬' },
    ];

    for (const product of products) {
        await prisma.product.upsert({ where: { sku: product.sku }, update: {}, create: product });
    }
    console.log('✓ Products seeded');

    // === DELIVERY SLOTS ===
    const slots = [
        { name: 'รอบเช้า', start_time: '10:00', end_time: '12:00', cutoff_time: '09:00', order_limit: 50 },
        { name: 'รอบเย็น', start_time: '16:00', end_time: '18:00', cutoff_time: '15:00', order_limit: 50 },
    ];

    for (const slot of slots) {
        await prisma.deliverySlot.create({ data: slot });
    }
    console.log('✓ Delivery slots seeded');

    console.log('🎉 Seeding completed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
