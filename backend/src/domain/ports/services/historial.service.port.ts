import { TipoEventoHistorial } from "../../entities/historial-beneficiario.entity.js";

export interface RegistrarEventoInput {
  beneficiarioId: string;
  tipoEvento: TipoEventoHistorial;
  descripcion: string;
  datosAnteriores?: Record<string, unknown> | null;
  datosNuevos?: Record<string, unknown> | null;
  usuarioId: string;
  metadata?: Record<string, unknown> | null;
}

export interface RegistrarEventosBulkInput {
  beneficiarioIds: string[];
  tipoEvento: TipoEventoHistorial;
  descripcion: string;
  datosAnteriores?: Record<string, unknown> | null;
  datosNuevos?: Record<string, unknown> | null;
  usuarioId: string;
  metadata?: Record<string, unknown> | null;
}

export interface IHistorialService {
  /**
   * Registra un evento para un beneficiario
   */
  registrarEvento(input: RegistrarEventoInput): Promise<void>;

  /**
   * Registra el mismo evento para múltiples beneficiarios (bulk operations)
   */
  registrarEventosBulk(input: RegistrarEventosBulkInput): Promise<void>;
}
