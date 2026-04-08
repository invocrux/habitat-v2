import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";

export interface CalcularCantidadTablaConsolidadaInput {
  condiciones: {
    columnaId: string;
    valores: string[];
  }[];
  filtroResponsable?: {
    columnaId: string;
    valor: string;
  };
}

export interface CalcularCantidadTablaConsolidadaResponse {
  cantidad: number;
}

export class CalcularCantidadTablaConsolidadaUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
  ) {}

  async ejecutar(
    proyectoId: string,
    input: CalcularCantidadTablaConsolidadaInput,
  ): Promise<CalcularCantidadTablaConsolidadaResponse> {
    const proyecto = await this.proyectoRepository.obtenerPorId(proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    const condiciones = (input.condiciones ?? []).filter(
      (condicion) =>
        typeof condicion.columnaId === "string" &&
        condicion.columnaId.length > 0 &&
        Array.isArray(condicion.valores),
    );

    const cantidad = await this.beneficiarioRepository.contarConCondiciones(
      proyectoId,
      condiciones,
      input.filtroResponsable,
    );

    return { cantidad };
  }
}
