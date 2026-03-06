import { HistorialBeneficiario } from "../../entities/historial-beneficiario.entity.js";

export interface IHistorialBeneficiarioRepository {
  /**
   * Registra un evento en el historial de un beneficiario
   */
  registrar(historial: HistorialBeneficiario): Promise<HistorialBeneficiario>;

  /**
   * Registra múltiples eventos en el historial (para operaciones bulk)
   */
  registrarMuchos(historiales: HistorialBeneficiario[]): Promise<void>;

  /**
   * Obtiene el historial de un beneficiario específico
   */
  obtenerPorBeneficiarioId(beneficiarioId: string): Promise<HistorialBeneficiario[]>;

  /**
   * Obtiene el historial de múltiples beneficiarios (para vistas de proyecto)
   */
  obtenerPorBeneficiarioIds(beneficiarioIds: string[]): Promise<HistorialBeneficiario[]>;
}
