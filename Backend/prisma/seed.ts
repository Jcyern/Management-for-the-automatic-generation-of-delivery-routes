import 'dotenv/config';
import { prisma } from './seed/client.js';
import { CreateFlota, CreateUsuarios } from './seed/createRows.js';
import { createLocalSnapshot } from './seed/createSnapshot.js';

async function main() {
  await CreateFlota(prisma);
  await CreateUsuarios(prisma);
  await createLocalSnapshot(prisma);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
