-- La solicitud se crea sin resultado; se completa al resolverla.
ALTER TABLE "Reprogramar" ALTER COLUMN "fechaResultado" DROP NOT NULL,
                          ALTER COLUMN "resultado" DROP NOT NULL;
