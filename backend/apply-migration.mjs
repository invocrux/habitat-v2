// apply-migration.mjs — runs via ESM node
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Step 1: Create the enum type
  await prisma.$executeRawUnsafe(`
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
    END $$
  `);
  console.log('Step 1: enum created');

  // Step 2: Add column
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "campo_personalizado"
      ADD COLUMN IF NOT EXISTS "seccion" "seccion_campo" NOT NULL DEFAULT 'SIN_CLASIFICAR'
  `);
  console.log('Step 2: column added');

  // Step 3: Backfill IDENTIFICADOR
  await prisma.$executeRawUnsafe(`
    UPDATE "campo_personalizado" SET "seccion" = 'IDENTIFICADOR' WHERE "es_identificador" = true
  `);
  console.log('Step 3: IDENTIFICADOR backfilled');

  // Step 4: Backfill VISIBLE_TODAS
  await prisma.$executeRawUnsafe(`
    UPDATE "campo_personalizado" SET "seccion" = 'VISIBLE_TODAS' WHERE "es_basico" = true AND "es_identificador" = false
  `);
  console.log('Step 4: VISIBLE_TODAS backfilled');

  // Step 5: Backfill INICIO
  await prisma.$executeRawUnsafe(`
    UPDATE "campo_personalizado" SET "seccion" = 'INICIO' WHERE "define_proceso" = true AND "tipo_proceso" = 'INICIO'
  `);
  console.log('Step 5: INICIO backfilled');

  // Step 6: Backfill ETAPA
  await prisma.$executeRawUnsafe(`
    UPDATE "campo_personalizado" SET "seccion" = 'ETAPA' WHERE "define_proceso" = true AND "tipo_proceso" = 'ETAPA'
  `);
  console.log('Step 6: ETAPA backfilled');

  // Step 7: Backfill FIN
  await prisma.$executeRawUnsafe(`
    UPDATE "campo_personalizado" SET "seccion" = 'FIN' WHERE "define_proceso" = true AND "tipo_proceso" = 'FIN'
  `);
  console.log('Step 7: FIN backfilled');

  // Step 8: Backfill VISIBLE_FASE
  await prisma.$executeRawUnsafe(`
    UPDATE "campo_personalizado"
    SET "seccion" = 'VISIBLE_FASE'
    WHERE
      "es_identificador" = false
      AND "es_basico" = false
      AND ("define_proceso" = false OR "tipo_proceso" IS NULL)
      AND "fase" IS NOT NULL
      AND "fase_configurada" = true
      AND "seccion" = 'SIN_CLASIFICAR'
  `);
  console.log('Step 8: VISIBLE_FASE backfilled');

  console.log('Migration complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
