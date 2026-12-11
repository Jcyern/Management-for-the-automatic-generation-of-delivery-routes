-- El vehículo se selecciona al generar la ruta y se persiste para que el
-- repartidor no tenga que volver a elegirlo al iniciar.
ALTER TABLE "Ruta" ADD COLUMN "idVehiculo" INTEGER;

ALTER TABLE "Ruta" ADD CONSTRAINT "Ruta_idVehiculo_fkey"
  FOREIGN KEY ("idVehiculo") REFERENCES "Vehiculo"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
