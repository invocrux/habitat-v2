import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { CampoPersonalizado } from "../entities/campo-personalizado.entity.js";
import { FaseBeneficiario } from "../entities/beneficiario.entity.js";

export interface ToggleEsBasicoDTO {
  proyectoId: string;
  campoId: string;
  esBasico: boolean;
  faseActual: FaseBeneficiario | null;
}

export interface ToggleEsBasicoResponse {
  id: string;
  fieldName: string;
  esBasico: boolean;
}

export class ToggleEsBasicoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
  ) {}

  async ejecutar(dto: ToggleEsBasicoDTO): Promise<ToggleEsBasicoResponse> {
    // 1. Verificar que el proyecto existe
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    // 2. Verificar que el campo existe
    const campo = await this.campoPersonalizadoRepository.obtenerCampoPorId(dto.campoId);
    if (!campo) {
      throw new Error("Campo no encontrado");
    }

    // 3. Verificar que el campo pertenece al proyecto
    if (campo.proyectoId !== dto.proyectoId) {
      throw new Error("El campo no pertenece al proyecto especificado");
    }

    // 4. No se permite modificar el campo identificador
    if (campo.esIdentificador) {
      throw new Error("No se puede modificar la propiedad esBasico del campo identificador");
    }

    // 5. Si se desactiva, faseActual es obligatoria
    if (!dto.esBasico && !dto.faseActual) {
      throw new Error("faseActual es requerida al desactivar esBasico");
    }

    const campoActualizado: CampoPersonalizado =
      await this.campoPersonalizadoRepository.actualizarEsBasico(dto.campoId, dto.esBasico, dto.faseActual);

    return {
      id: campoActualizado.id,
      fieldName: campoActualizado.nombre,
      esBasico: campoActualizado.esBasico,
    };
  }
}
