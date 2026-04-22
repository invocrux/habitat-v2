-- Add fase_configurada flag to campo_personalizado
ALTER TABLE campo_personalizado ADD COLUMN IF NOT EXISTS fase_configurada BOOLEAN NOT NULL DEFAULT false;
