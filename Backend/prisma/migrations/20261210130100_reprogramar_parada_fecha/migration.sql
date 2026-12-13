-- La reprogramación se solicita por parada y la fecha nueva la define el
-- coordinador al aprobar. Los registros antiguos conservan ambos campos nulos.
ALTER TABLE "Reprogramar" ADD COLUMN "idParada" INTEGER;
ALTER TABLE "Reprogramar" ADD COLUMN "fechaReprogramada" TIMESTAMP(3);

CREATE INDEX "Reprogramar_idPedido_idx" ON "Reprogramar"("idPedido");
CREATE INDEX "Reprogramar_idParada_idx" ON "Reprogramar"("idParada");

ALTER TABLE "Reprogramar" ADD CONSTRAINT "Reprogramar_idParada_fkey"
  FOREIGN KEY ("idParada") REFERENCES "Parada"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
