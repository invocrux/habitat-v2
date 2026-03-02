import { ValorCampoBeneficiario } from "../../entities/valor-campo-beneficiario.entity.js";

export interface IValorCampoBeneficiarioRepository {
  crearValor(valor: ValorCampoBeneficiario): Promise<ValorCampoBeneficiario>;
  crearMuchosValores(valores: ValorCampoBeneficiario[]): Promise<ValorCampoBeneficiario[]>;
  obtenerValoresPorProyecto(proyectoId: string): Promise<ValorCampoBeneficiario[]>;
  /**
   * Obtiene todos los valores de un campo específico.
   * Útil para validar duplicados usando el campo identificador.
   */
  obtenerValoresPorCampo(campoId: string): Promise<string[]>;
  actualizarValor(id: string, valor: string): Promise<ValorCampoBeneficiario>;
  eliminarValor(id: string): Promise<void>;
  eliminarValoresPorBeneficiario(beneficiarioId: string): Promise<void>;
}
