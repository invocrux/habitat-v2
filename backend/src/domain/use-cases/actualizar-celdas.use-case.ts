import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { IHistorialBeneficiarioRepository } from "../ports/repositories/historial-beneficiario.repository.port.js";
import {
  ActualizarCeldasDTO,
  ActualizarCeldasResponse,
} from "../../application/dtos/actualizar-celdas.dto.js";
import { HistorialBeneficiario, TipoEventoHistorial } from "../entities/historial-beneficiario.entity.js";
import { CampoPersonalizado } from "../entities/campo-personalizado.entity.js";

export class ActualizarCeldasUseCase {
  constructor(
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly valorCampoRepository: IValorCampoBeneficiarioRepository,
    private readonly historialRepository: IHistorialBeneficiarioRepository,
  ) {}

  async ejecutar(dto: ActualizarCeldasDTO, usuarioId: string): Promise<ActualizarCeldasResponse> {
    const errors: string[] = [];

    // Obtener todos los campos del proyecto para mapear nombre -> campoId
    const campos = await this.campoPersonalizadoRepository.obtenerCamposPorProyecto(dto.proyectoId);
    const camposPorNombre = new Map<string, string>(
      campos.map((c: CampoPersonalizado) => [c.nombre, c.id])
    );

    // Preparar todas las celdas para batch update
    const celdasParaBatch: Array<{
      beneficiarioId: string;
      campoId: string;
      valor: string;
    }> = [];

    // Track de cambios por beneficiario para historial
    const cambiosPorBeneficiario = new Map<string, Record<string, string>>();

    // Procesar y validar todas las celdas
    for (const celda of dto.celdas) {
      for (const [fieldName, valor] of Object.entries(celda.cambios)) {
        const campoId = camposPorNombre.get(fieldName);

        if (!campoId) {
          errors.push(`Campo "${fieldName}" no encontrado en el proyecto`);
          continue;
        }

        celdasParaBatch.push({
          beneficiarioId: celda.beneficiarioId,
          campoId,
          valor,
        });

        // Track para historial
        if (!cambiosPorBeneficiario.has(celda.beneficiarioId)) {
          cambiosPorBeneficiario.set(celda.beneficiarioId, {});
        }
        cambiosPorBeneficiario.get(celda.beneficiarioId)![fieldName] = valor;
      }
    }

    // Ejecutar batch update
    let updated = 0;
    if (celdasParaBatch.length > 0) {
      try {
        updated = await this.valorCampoRepository.actualizarCeldasBatch(
          celdasParaBatch,
          usuarioId,
        );
      } catch (error) {
        errors.push(`Error en actualización batch: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    }

    // Registrar historial para cada beneficiario modificado
    for (const [beneficiarioId, cambios] of cambiosPorBeneficiario) {
      if (Object.keys(cambios).length > 0) {
        const historial = new HistorialBeneficiario({
          beneficiarioId,
          tipoEvento: TipoEventoHistorial.EDICION,
          descripcion: `Edición de campos: ${Object.keys(cambios).join(", ")}`,
          datosAnteriores: null,
          datosNuevos: cambios,
          usuarioId,
          fechaEvento: new Date(),
        });

        try {
          await this.historialRepository.registrar(historial);
        } catch (error) {
          // No fallar por error de historial, solo loguear
          console.error("Error al registrar historial:", error);
        }
      }
    }

    return { updated, errors };
  }
}
