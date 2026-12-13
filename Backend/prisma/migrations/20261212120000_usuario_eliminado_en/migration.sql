-- Baja lógica de usuarios: el registro se conserva para no perder el
-- historial de pedidos, rutas, asignaciones y reprogramaciones.
ALTER TABLE "Usuario" ADD COLUMN "eliminadoEn" TIMESTAMP(3);
