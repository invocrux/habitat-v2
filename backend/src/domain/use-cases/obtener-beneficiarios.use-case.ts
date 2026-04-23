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

    // 2. Obtener las columnas visibles para esta fase (sección-driven)
    // obtenerCamposPorProyectoYFase now returns VISIBLE_TODAS + IDENTIFICADOR (global)
    // plus VISIBLE_FASE + INICIO + ETAPA + FIN that belong to this phase.
    const camposVisibles = await this.campoPersonalizadoRepository.obtenerCamposPorProyectoYFase(dto.proyectoId, dto.fase);

    // For value lookup we also need the identifier (already included in camposVisibles)
    const todosLosCampos = camposVisibles.sort((a, b) => a.orden - b.orden);

    // Construir set de IDs para búsqueda
    const campoIdsParaBusqueda = new Set(todosLosCampos.map((c) => c.id));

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
      seccion: campo.seccion,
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
      campoIds: [...campoIdsParaBusqueda],
      search: dto.search,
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
