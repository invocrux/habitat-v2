import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { EliminarBeneficiarioDTO } from "../../application/dtos/eliminar-beneficiario.dto.js";

export class EliminarBeneficiarioUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
  ) {}

  async ejecutar(dto: EliminarBeneficiarioDTO): Promise<void> {
    // 1. Verificar que el proyecto existe
    const proyecto = await this.proyectoRepository.obtenerPorId(dto.proyectoId);
    if (!proyecto) {
      throw new Error("Proyecto no encontrado");
    }

    // 2. Verificar que el beneficiario existe
    const beneficiario = await this.beneficiarioRepository.obtenerBeneficiarioPorId(dto.beneficiarioId);
    if (!beneficiario) {
      throw new Error("Beneficiario no encontrado");
    }

    // 3. Verificar que el beneficiario pertenece al proyecto
    if (beneficiario.proyectoId !== dto.proyectoId) {
      throw new Error("El beneficiario no pertenece al proyecto especificado");
    }

    // 4. Eliminar el beneficiario (los valores asociados se eliminan en cascada)
    await this.beneficiarioRepository.eliminarBeneficiarioPorId(dto.beneficiarioId);
  }
}
