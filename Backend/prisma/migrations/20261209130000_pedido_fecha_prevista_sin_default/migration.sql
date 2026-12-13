-- Alinea la base de datos con prisma/schema.prisma: fechaPrevista es
-- obligatoria y siempre la resuelve la aplicación (ver PrismaPedidoRepository),
-- por lo que el DEFAULT CURRENT_TIMESTAMP añadido en la migración
-- 20261030120000_sincronizar_schema no debe existir.
ALTER TABLE "Pedido" ALTER COLUMN "fechaPrevista" DROP DEFAULT;
