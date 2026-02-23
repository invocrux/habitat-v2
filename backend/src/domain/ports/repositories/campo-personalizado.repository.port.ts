import { FaseBeneficiario } from "../../entities/beneficiario.entity.js";
import { CampoPersonalizado } from "../../entities/campo-personalizado.entity.js";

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
}
