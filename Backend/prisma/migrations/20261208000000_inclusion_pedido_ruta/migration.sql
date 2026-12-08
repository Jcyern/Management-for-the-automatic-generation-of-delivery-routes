-- Historial de pedidos incluidos en rutas para reportes de reincidencia.
CREATE TABLE "InclusionPedidoRuta" (
    "id" SERIAL NOT NULL,
    "idPedido" INTEGER NOT NULL,
    "idRuta" INTEGER,
    "fechaInclusion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InclusionPedidoRuta_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "InclusionPedidoRuta_idPedido_idRuta_key" ON "InclusionPedidoRuta"("idPedido", "idRuta");
CREATE INDEX "InclusionPedidoRuta_idPedido_fechaInclusion_idx" ON "InclusionPedidoRuta"("idPedido", "fechaInclusion");
CREATE INDEX "InclusionPedidoRuta_idRuta_fechaInclusion_idx" ON "InclusionPedidoRuta"("idRuta", "fechaInclusion");

ALTER TABLE "InclusionPedidoRuta" ADD CONSTRAINT "InclusionPedidoRuta_idPedido_fkey" FOREIGN KEY ("idPedido") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InclusionPedidoRuta" ADD CONSTRAINT "InclusionPedidoRuta_idRuta_fkey" FOREIGN KEY ("idRuta") REFERENCES "Ruta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Registra las inclusiones existentes al momento de aplicar la migración.
INSERT INTO "InclusionPedidoRuta" ("idPedido", "idRuta", "fechaInclusion")
SELECT p."id", p."idRuta", r."fechaRealizacion"
FROM "Pedido" p
JOIN "Ruta" r ON r."id" = p."idRuta"
WHERE p."idRuta" IS NOT NULL;
