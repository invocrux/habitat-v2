import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";

export interface ObtenerValoresUnicosCampoResponse {
  valores: string[];
}

export class ObtenerValoresUnicosCampoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
  ) {}

  async ejecutar(
    proyectoId: string,
    columnaId: string,
  ): Promise<ObtenerValoresUnicosCampoResponse> {
    const proyecto = await this.proyectoRepository.obtenerPorId(proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    const valores = await this.beneficiarioRepository.obtenerValoresUnicosCampo(
      proyectoId,
      columnaId,
    );

    return { valores };
  }
}
