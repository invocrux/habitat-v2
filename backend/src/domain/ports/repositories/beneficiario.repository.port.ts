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
}

export interface BeneficiarioConValores {
  id: string;
  valores: Record<string, string | null>;
}

export interface ObtenerBeneficiariosPaginadosResult {
  beneficiarios: BeneficiarioConValores[];
  total: number;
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
  eliminarBeneficiarioPorId(id: string): Promise<void>;
  eliminarMuchosBeneficiarios(beneficiarios: Beneficiario[]): Promise<void>;
}
