-- Estados nuevos para el flujo de reprogramación por parada.
-- Se separa del resto de cambios porque Postgres no permite usar un valor de
-- enum recién creado dentro de la misma transacción.
ALTER TYPE "EstadoParada" ADD VALUE IF NOT EXISTS 'Reprogramacion_Solicitada';
ALTER TYPE "EstadoParada" ADD VALUE IF NOT EXISTS 'Reprogramada';
