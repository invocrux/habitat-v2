import {
  Beneficiario,
  FaseBeneficiario,
} from "../../entities/beneficiario.entity.js";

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
  eliminarBeneficiarioPorId(id: string): Promise<void>;
  eliminarMuchosBeneficiarios(beneficiarios: Beneficiario[]): Promise<void>;
}
