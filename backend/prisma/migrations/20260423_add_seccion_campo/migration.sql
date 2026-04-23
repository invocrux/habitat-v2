-- Create SeccionCampo enum
DO $$ BEGIN
  CREATE TYPE "seccion_campo" AS ENUM (
    'SIN_CLASIFICAR',
    'VISIBLE_FASE',
    'VISIBLE_TODAS',
    'IDENTIFICADOR',
    'INICIO',
    'ETAPA',
    'FIN'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Add seccion column to campo_personalizado
ALTER TABLE "campo_personalizado"
  ADD COLUMN IF NOT EXISTS "seccion" "seccion_campo" NOT NULL DEFAULT 'SIN_CLASIFICAR';

-- Backfill: IDENTIFICADOR
UPDATE "campo_personalizado"
SET "seccion" = 'IDENTIFICADOR'
WHERE "es_identificador" = true;

-- Backfill: VISIBLE_TODAS (esBasico = true, not identifier)
UPDATE "campo_personalizado"
SET "seccion" = 'VISIBLE_TODAS'
WHERE "es_basico" = true AND "es_identificador" = false;

-- Backfill: INICIO
UPDATE "campo_personalizado"
SET "seccion" = 'INICIO'
WHERE "define_proceso" = true AND "tipo_proceso" = 'INICIO';

-- Backfill: ETAPA
UPDATE "campo_personalizado"
SET "seccion" = 'ETAPA'
WHERE "define_proceso" = true AND "tipo_proceso" = 'ETAPA';

-- Backfill: FIN
UPDATE "campo_personalizado"
SET "seccion" = 'FIN'
WHERE "define_proceso" = true AND "tipo_proceso" = 'FIN';

-- Backfill: VISIBLE_FASE - columns with a phase, configured, not already classified above
UPDATE "campo_personalizado"
SET "seccion" = 'VISIBLE_FASE'
WHERE
  "es_identificador" = false
  AND "es_basico" = false
  AND ("define_proceso" = false OR "tipo_proceso" IS NULL)
  AND "fase" IS NOT NULL
  AND "fase_configurada" = true
  AND "seccion" = 'SIN_CLASIFICAR';
