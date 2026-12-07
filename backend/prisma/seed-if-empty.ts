import { PrismaClient } from '@prisma/client';
import { execFileSync } from 'node:child_process';

const prisma = new PrismaClient();

async function main() {
  const productCount = await prisma.product.count();
  if (productCount > 0) {
    console.log(`Catalog already contains ${productCount} products; skipping the initial seed.`);
    return;
  }

  console.log('Catalog is empty; seeding the initial production catalog.');
  execFileSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'prisma/seed.ts'], {
    stdio: 'inherit',
  });
}

main()
  .catch((error) => {
    console.error('Initial catalog seed failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
