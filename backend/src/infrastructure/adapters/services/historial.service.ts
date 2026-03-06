import {
  IHistorialService,
  RegistrarEventoInput,
  RegistrarEventosBulkInput,
} from "../../../domain/ports/services/historial.service.port.js";
import { IHistorialBeneficiarioRepository } from "../../../domain/ports/repositories/historial-beneficiario.repository.port.js";
import { HistorialBeneficiario } from "../../../domain/entities/historial-beneficiario.entity.js";

export class HistorialService implements IHistorialService {
  constructor(
    private readonly historialRepository: IHistorialBeneficiarioRepository,
  ) {}

  async registrarEvento(input: RegistrarEventoInput): Promise<void> {
    const historial = new HistorialBeneficiario({
      beneficiarioId: input.beneficiarioId,
      tipoEvento: input.tipoEvento,
      descripcion: input.descripcion,
      datosAnteriores: input.datosAnteriores,
      datosNuevos: input.datosNuevos,
      usuarioId: input.usuarioId,
      metadata: input.metadata,
    });

    await this.historialRepository.registrar(historial);
  }

  async registrarEventosBulk(input: RegistrarEventosBulkInput): Promise<void> {
    if (input.beneficiarioIds.length === 0) return;

    const historiales = input.beneficiarioIds.map(
      (beneficiarioId) =>
        new HistorialBeneficiario({
          beneficiarioId,
          tipoEvento: input.tipoEvento,
          descripcion: input.descripcion,
          datosAnteriores: input.datosAnteriores,
          datosNuevos: input.datosNuevos,
          usuarioId: input.usuarioId,
          metadata: input.metadata,
        }),
    );

    await this.historialRepository.registrarMuchos(historiales);
  }
}
