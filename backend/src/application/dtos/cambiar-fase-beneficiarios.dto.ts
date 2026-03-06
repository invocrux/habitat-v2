import { FaseBeneficiario } from "../../domain/entities/beneficiario.entity.js";

export interface CambiarFaseBeneficiariosDTO {
  /**
   * ID del proyecto
   */
  proyectoId: string;

  /**
   * Lista de valores del campo identificador (cédulas) de los beneficiarios a mover
   */
  cedulas: string[];

  /**
   * Fase destino a la que se moverán los beneficiarios
   */
  faseDestino: FaseBeneficiario;
}

export interface CambiarFaseBeneficiariosResponse {
  /**
   * Cantidad de beneficiarios movidos exitosamente
   */
  moved: number;

  /**
   * Cédulas que no se encontraron en el proyecto
   */
  notFound: string[];

  /**
   * Fase origen desde la que se movieron (para referencia)
   */
  faseOrigen: string;

  /**
   * Fase destino a la que se movieron
   */
  faseDestino: string;
}
