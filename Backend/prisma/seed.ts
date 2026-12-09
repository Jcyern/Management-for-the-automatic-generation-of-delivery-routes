import 'dotenv/config';
import { prisma } from './seed/client.js';
import {
  createCentrosHabana,
  createPedidosHabana,
  createRutasHabana,
  createZonasHabana,
} from './seed/createHabana.js';
import { CreateFlota, CreateUsuarios } from './seed/createRows.js';

async function main() {
  await CreateFlota(prisma);
  await CreateUsuarios(prisma);
  await createZonasHabana(prisma);
  const centros = await createCentrosHabana(prisma);
  await createPedidosHabana(prisma, centros);
  await createRutasHabana(prisma, centros);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
