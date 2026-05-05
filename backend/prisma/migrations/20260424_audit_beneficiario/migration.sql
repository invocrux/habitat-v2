-- Add new event types to tipo_evento_historial enum
DO $$ BEGIN
  ALTER TYPE "tipo_evento_historial" ADD VALUE IF NOT EXISTS 'IMPORTACION';
EXCEPTION WHEN others THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "tipo_evento_historial" ADD VALUE IF NOT EXISTS 'EDICION_CAMPO';
EXCEPTION WHEN others THEN null;
END $$;

-- Create audit_beneficiario table (audit subject, survives beneficiary deletion)
CREATE TABLE IF NOT EXISTS "audit_beneficiario" (
  "id"               TEXT         NOT NULL,
  "proyecto_id"      TEXT         NOT NULL,
  "beneficiario_id"  TEXT,
  "display_name"     TEXT,
  "identifier"       TEXT,
  "initials"         TEXT,
  "is_deleted"       BOOLEAN      NOT NULL DEFAULT false,
  "deleted_at"       TIMESTAMPTZ,
  "subject_snapshot" JSONB,
  "created_at"       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  "updated_at"       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT "audit_beneficiario_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "audit_beneficiario_proyecto_id_fkey"
    FOREIGN KEY ("proyecto_id") REFERENCES "proyecto"("id") ON DELETE CASCADE,
  CONSTRAINT "audit_beneficiario_beneficiario_id_fkey"
    FOREIGN KEY ("beneficiario_id") REFERENCES "beneficiario"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "audit_beneficiario_proyecto_id_idx"    ON "audit_beneficiario"("proyecto_id");
CREATE INDEX IF NOT EXISTS "audit_beneficiario_beneficiario_id_idx" ON "audit_beneficiario"("beneficiario_id");

-- Create audit_evento_beneficiario table
CREATE TABLE IF NOT EXISTS "audit_evento_beneficiario" (
  "id"               TEXT         NOT NULL,
  "audit_subject_id" TEXT         NOT NULL,
  "proyecto_id"      TEXT         NOT NULL,
  "event_type"       "tipo_evento_historial" NOT NULL,
  "source"           TEXT,
  "summary"          TEXT         NOT NULL,
  "changes"          JSONB,
  "context"          JSONB,
  "actor_user_id"    TEXT,
  "actor_snapshot"   JSONB,
  "group_id"         TEXT,
  "created_at"       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT "audit_evento_beneficiario_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "audit_evento_beneficiario_audit_subject_id_fkey"
    FOREIGN KEY ("audit_subject_id") REFERENCES "audit_beneficiario"("id") ON DELETE CASCADE,
  CONSTRAINT "audit_evento_beneficiario_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id") REFERENCES "usuario"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "audit_evento_beneficiario_audit_subject_id_idx" ON "audit_evento_beneficiario"("audit_subject_id");
CREATE INDEX IF NOT EXISTS "audit_evento_beneficiario_proyecto_id_idx"       ON "audit_evento_beneficiario"("proyecto_id");
CREATE INDEX IF NOT EXISTS "audit_evento_beneficiario_event_type_idx"        ON "audit_evento_beneficiario"("event_type");
CREATE INDEX IF NOT EXISTS "audit_evento_beneficiario_created_at_idx"        ON "audit_evento_beneficiario"("created_at");
CREATE INDEX IF NOT EXISTS "audit_evento_beneficiario_group_id_idx"          ON "audit_evento_beneficiario"("group_id");
