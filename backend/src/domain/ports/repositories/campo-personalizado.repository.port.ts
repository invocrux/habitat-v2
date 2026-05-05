import { FaseBeneficiario } from "../../entities/beneficiario.entity.js";
import { CampoPersonalizado, TipoDato, TipoProceso, SeccionCampo } from "../../entities/campo-personalizado.entity.js";

export interface ICampoPersonalizadoRepository {
  crearCampo(campo: CampoPersonalizado): Promise<CampoPersonalizado>;
  crearMuchosCampos(campos: CampoPersonalizado[]): Promise<CampoPersonalizado[]>;
  obtenerCampoPorId(id: string): Promise<CampoPersonalizado | null>;
  obtenerCamposPorProyecto(proyectoId: string): Promise<CampoPersonalizado[]>;
  obtenerBasicosPorProyecto(proyectoId: string): Promise<CampoPersonalizado[]>;
  obtenerCamposPorProyectoYFase(
    proyectoId: string,
    fase: FaseBeneficiario,
  ): Promise<CampoPersonalizado[]>;
  /**
   * Obtiene el campo identificador de un proyecto (es_identificador = true).
   */
  obtenerCampoIdentificador(proyectoId: string): Promise<CampoPersonalizado | null>;
  /**
   * Obtiene un campo por nombre dentro de un proyecto.
   */
  obtenerCampoPorNombre(proyectoId: string, nombre: string): Promise<CampoPersonalizado | null>;
  /**
   * Obtiene el máximo orden de los campos de un proyecto.
   */
  obtenerMaxOrden(proyectoId: string): Promise<number>;
  /**
   * Actualiza el número de etapa de un campo por su nombre dentro de un proyecto.
   */
  actualizarNumeroEtapa(proyectoId: string, fieldName: string, nuevoNumero: number): Promise<void>;
  /**
   * Incrementa el orden de todos los campos de un proyecto que tengan orden >= fromOrden.
   */
  incrementarOrdenDesde(proyectoId: string, fromOrden: number): Promise<void>;
  /**
   * Actualiza el orden de múltiples campos en una sola transacción.
   */
  actualizarOrdenMultiple(campos: { id: string; orden: number }[]): Promise<void>;
  /**
   * Elimina un campo personalizado por su ID.
   * Los valores asociados se eliminan en cascada.
   */
  eliminarCampo(id: string): Promise<void>;
  /**
   * Actualiza nombre y/o configuración de proceso de un campo.
   */
  actualizarCampo(id: string, data: {
    nombre?: string;
    opciones?: string[];
    defineProceso?: boolean;
    tipoProceso?: TipoProceso | null;
    numeroEtapa?: number | null;
  }): Promise<CampoPersonalizado>;
  /**
   * Actualiza campo incluyendo cambio de tipoDato.
   * Usado por ConfigurarCampoUseCase.
   */
  actualizarCampoConTipo(id: string, data: {
    nombre?: string;
    tipoDato?: TipoDato;
    opciones?: string[];
  }): Promise<CampoPersonalizado>;
  /**
   * Actualiza únicamente la propiedad esBasico de un campo.
   * Si esBasico = true → fase = null (pertenece a todas).
   * Si esBasico = false → fase = faseActual (se restaura la fase provista).
   * No permite modificar campos identificadores.
   */
  actualizarEsBasico(id: string, esBasico: boolean, faseActual: FaseBeneficiario | null): Promise<CampoPersonalizado>;
  /**
   * Configura en bulk un conjunto de campos de un proyecto.
   * Actualiza esBasico, esIdentificador, defineProceso, tipoProceso, numeroEtapa, fase y orden.
   * Usado por el modal de configuración de fases.
   */
  configurarCamposBulk(
    proyectoId: string,
    campos: Array<{
      id: string;
      esBasico: boolean;
      esIdentificador: boolean;
      defineProceso: boolean;
      tipoProceso: TipoProceso | null;
      numeroEtapa: number | null;
      fase: FaseBeneficiario | null;
      orden: number;
      faseConfigurada: boolean;
      seccion: SeccionCampo;
    }>,
  ): Promise<void>;
}
