import {
  Beneficiario,
  FaseBeneficiario,
} from "../../entities/beneficiario.entity.js";

export interface ObtenerBeneficiariosPaginadosParams {
  proyectoId: string;
  fase: FaseBeneficiario;
  filtros: Record<string, string[]>; // campoId -> valores
  page: number;
  limit: number;
  campoIds: string[]; // IDs de campos a incluir en valores
  search?: string; // texto libre — case-insensitive contains en valor_campo_beneficiario.valor
}

export interface BeneficiarioConValores {
  id: string;
  valores: Record<string, string | null>;
}

export interface ObtenerBeneficiariosPaginadosResult {
  beneficiarios: BeneficiarioConValores[];
  total: number;
}

export interface CambiarFaseResult {
  beneficiariosActualizados: string[]; // IDs de los beneficiarios actualizados
  faseAnterior: FaseBeneficiario;
}

export interface IBeneficiarioRepository {
  crearBeneficiario(beneficiario: Beneficiario): Promise<Beneficiario>;
  crearMuchosBeneficiarios(
    beneficiarios: Beneficiario[],
  ): Promise<Beneficiario[]>;
  obtenerBeneficiarioPorId(id: string): Promise<Beneficiario | null>;
  obtenerBeneficiariosPorIdProyecto(proyectoId: string): Promise<Beneficiario[]>;
  obtenerPorProyectoYFase(
    proyectoId: string,
    fase: FaseBeneficiario,
  ): Promise<Beneficiario[]>;
  obtenerBeneficiariosPaginados(
    params: ObtenerBeneficiariosPaginadosParams,
  ): Promise<ObtenerBeneficiariosPaginadosResult>;
  /**
   * Obtiene todos los beneficiarios del proyecto sin filtrar por fase,
   * incluyendo sus valores para los campos especificados.
   */
  obtenerTodosPorProyectoConValores(
    proyectoId: string,
    campoIds: string[],
  ): Promise<BeneficiarioConValores[]>;
  eliminarBeneficiarioPorId(id: string): Promise<void>;
  eliminarMuchosBeneficiarios(beneficiarios: Beneficiario[]): Promise<void>;
  
  /**
   * Cambia la fase de múltiples beneficiarios
   * @returns Los IDs de los beneficiarios actualizados y su fase anterior
   */
  cambiarFase(
    beneficiarioIds: string[],
    nuevaFase: FaseBeneficiario,
    usuarioId: string,
  ): Promise<number>;

  /**
   * Cuenta cuántos beneficiarios tienen cada valor para un campo dado.
   * Ignora beneficiarios sin valor para ese campo.
   */
  contarPorValorCampo(
    proyectoId: string,
    campoId: string,
  ): Promise<{ valor: string; count: number }[]>;

  /**
   * Obtiene valores únicos reales de un campo para beneficiarios del proyecto.
   * También indica si existen registros con el campo vacío o nulo.
   * Si se pasa `fase`, sólo considera beneficiarios en esa fase.
   */
  obtenerValoresUnicosCampo(
    proyectoId: string,
    campoId: string,
    fase?: FaseBeneficiario,
  ): Promise<{ valores: string[]; tieneVacios: boolean; conteos: { valor: string; count: number }[]; countVacios: number }>;

  /**
   * Cuenta beneficiarios aplicando múltiples condiciones (AND) y filtro opcional por responsable.
   */
  contarConCondiciones(
    proyectoId: string,
    condiciones: { columnaId: string; valores: string[] }[],
    filtroResponsable?: { columnaId: string; valor: string },
  ): Promise<number>;
}
