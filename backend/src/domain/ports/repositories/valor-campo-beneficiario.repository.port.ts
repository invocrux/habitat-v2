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
  /**
   * Obtiene todos los valores de un campo junto con la fase del beneficiario asociado.
   * Útil para mostrar en qué fase existe cada valor identificador en la UI de duplicados.
   */
  obtenerValoresConFasePorCampo(campoId: string): Promise<Array<{ value: string; fase: string }>>;
  /**
   * Obtiene beneficiarioIds por valores de un campo (para bulk edit).
   * Retorna mapa de valor -> beneficiarioId
   */
  obtenerBeneficiarioIdsPorValoresCampo(
    campoId: string,
    valores: string[],
  ): Promise<Map<string, string>>;
  /**
   * Actualiza o crea valores en masa para un campo específico.
   * Si el valor ya existe, lo actualiza. Si no existe, lo crea.
   */
  upsertValoresPorCampoYBeneficiarios(
    campoId: string,
    beneficiarioIds: string[],
    nuevoValor: string,
    modificadoBy: string,
  ): Promise<number>;
  actualizarValor(id: string, valor: string): Promise<ValorCampoBeneficiario>;
  /**
   * Actualiza el valor de una celda específica por beneficiarioId y campoId.
   * Si no existe, lo crea. Retorna true si se actualizó/creó.
   */
  actualizarCelda(
    beneficiarioId: string,
    campoId: string,
    valor: string,
    modificadoBy: string,
  ): Promise<boolean>;
  /**
   * Actualiza múltiples celdas en batch usando una transacción.
   * Mucho más eficiente que llamar actualizarCelda en un loop.
   */
  actualizarCeldasBatch(
    celdas: Array<{
      beneficiarioId: string;
      campoId: string;
      valor: string;
    }>,
    modificadoBy: string,
  ): Promise<number>;
  /**
   * Obtiene valores actuales para pares (beneficiarioId, campoId).
   * Retorna mapa de "beneficiarioId|campoId" -> valor actual (string | null).
   * Usado para capturar estado previo antes de una edición batch.
   */
  obtenerValoresPorBeneficiarioYCampos(
    pares: Array<{ beneficiarioId: string; campoId: string }>,
  ): Promise<Map<string, string | null>>;
  eliminarValor(id: string): Promise<void>;
  eliminarValoresPorBeneficiario(beneficiarioId: string): Promise<void>;
  /**
   * Returns raw (non-normalized) valores for a given field, including nulls.
   * Used for type-change compatibility preview and cleanup.
   */
  obtenerValoresRawPorCampo(campoId: string): Promise<(string | null)[]>;
  /**
   * Sets to null all valores for a given field whose value is NOT in the
   * compatibleValues set. Used during field type-change cleanup.
   * Returns the count of rows cleared.
   */
  limpiarValoresIncompatibles(
    campoId: string,
    compatibleValues: string[],
  ): Promise<number>;
}
