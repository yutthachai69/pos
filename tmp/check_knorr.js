
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const product = await prisma.product.findFirst({
    where: {
      name: {
        contains: 'คนอร์'
      }
    }
  });

  if (product) {
    console.log('Product Found:');
    console.log(JSON.stringify(product, null, 2));
    
    // Auto-fix if it's per_weight but shouldn't be (as per user's confusion)
    if (product.sale_type === 'per_weight') {
      console.log('\n--- AUTO-FIXING ---');
      const updated = await prisma.product.update({
        where: { id: product.id },
        data: { sale_type: 'per_piece' }
      });
      console.log('Updated Product:');
      console.log(JSON.stringify(updated, null, 2));
    } else {
      console.log('Product is already per_piece/not per_weight.');
    }
  } else {
    console.log('Product not found with that name.');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
