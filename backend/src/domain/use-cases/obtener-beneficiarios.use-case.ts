import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { ObtenerBeneficiariosDTO } from "../../application/dtos/obtener-beneficiarios.dto.js";
import {
  IObtenerBeneficiariosResponse,
  IHeaderColumn,
  IBeneficiarioRow,
} from "../../application/inputs/obtener-beneficiarios.inputs.js";
import { CampoPersonalizado } from "../entities/campo-personalizado.entity.js";

export class ObtenerBeneficiariosUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
  ) {}

  async ejecutar(dto: ObtenerBeneficiariosDTO): Promise<IObtenerBeneficiariosResponse> {
    // 1. Obtener el proyecto
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    // 2. Obtener las columnas (campos básicos + campos de la fase)
    const [camposBasicos, camposFase] = await Promise.all([
      this.campoPersonalizadoRepository.obtenerBasicosPorProyecto(dto.proyectoId),
      this.campoPersonalizadoRepository.obtenerCamposPorProyectoYFase(dto.proyectoId, dto.fase),
    ]);

    // Combinar y ordenar por 'orden'
    const todosLosCampos = [...camposBasicos, ...camposFase].sort((a, b) => a.orden - b.orden);

    // Mapear a headers
    const headers: IHeaderColumn[] = todosLosCampos.map((campo) => ({
      id: campo.id,
      fieldName: campo.nombre,
      dataType: campo.tipoDato,
      esBasico: campo.esBasico,
      orden: campo.orden,
      esIdentificador: campo.esIdentificador,
      opciones: campo.opciones,
      definesProcess: campo.defineProceso,
      processType: campo.tipoProceso,
      stageNumber: campo.numeroEtapa,
      faseConfigurada: campo.faseConfigurada,
    }));

    // 3. Construir mapa de fieldName -> campoId para los filtros
    const campoIdPorNombre = new Map<string, string>();
    todosLosCampos.forEach((campo) => {
      campoIdPorNombre.set(campo.nombre, campo.id);
    });

    // 4. Convertir filtros de fieldName a campoId
    const filtrosPorCampoId: Record<string, string[]> = {};
    for (const [fieldName, valores] of Object.entries(dto.filtros)) {
      const campoId = campoIdPorNombre.get(fieldName);
      if (campoId && valores.length > 0) {
        filtrosPorCampoId[campoId] = valores;
      }
    }

    // 5. Obtener beneficiarios con sus valores (paginado y filtrado)
    const { beneficiarios, total } = await this.beneficiarioRepository.obtenerBeneficiariosPaginados({
      proyectoId: dto.proyectoId,
      fase: dto.fase,
      filtros: filtrosPorCampoId,
      page: dto.page,
      limit: dto.limit,
      campoIds: todosLosCampos.map((c) => c.id),
    });

    // 6. Mapear a rows
    const rows: IBeneficiarioRow[] = beneficiarios.map((b) => ({
      id: b.id,
      valores: b.valores,
    }));

    return {
      nombreProyecto: proyecto.nombre,
      headers,
      rows,
      total,
      page: dto.page,
      limit: dto.limit,
    };
  }
}
