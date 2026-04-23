import { ObtenerColumnasProyectoDTO } from "../../application/dtos/obtener-columnas-proyecto.dto.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { SeccionCampo } from "../entities/campo-personalizado.entity.js";

export interface ColumnaProyectoResponse {
  id: string;
  fieldName: string;
  dataType: string;
  fase: string | null;
  esBasico: boolean;
  esIdentificador: boolean;
  orden: number;
  opciones: string[];
  definesProcess: boolean;
  processType: string | null;
  stageNumber: number | null;
  faseConfigurada: boolean;
  seccion: SeccionCampo;
}

export interface ObtenerColumnasProyectoResponse {
  proyectoId: string;
  nombreProyecto: string;
  columns: ColumnaProyectoResponse[];
}

export class ObtenerColumnasProyectoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
  ) {}

  async ejecutar(
    dto: ObtenerColumnasProyectoDTO,
  ): Promise<ObtenerColumnasProyectoResponse> {
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    const campos = await this.campoPersonalizadoRepository.obtenerCamposPorProyecto(
      dto.proyectoId,
    );

    const columns = campos
      .sort((a, b) => a.orden - b.orden)
      .map((campo) => ({
        id: campo.id,
        fieldName: campo.nombre,
        dataType: campo.tipoDato,
        fase: campo.fase,
        esBasico: campo.esBasico,
        esIdentificador: campo.esIdentificador,
        orden: campo.orden,
        opciones: campo.opciones,
        definesProcess: campo.defineProceso,
        processType: campo.tipoProceso,
        stageNumber: campo.numeroEtapa,
        faseConfigurada: campo.faseConfigurada,
        seccion: campo.seccion,
      }));

    return {
      proyectoId: proyecto.id,
      nombreProyecto: proyecto.nombre,
      columns,
    };
  }
}
