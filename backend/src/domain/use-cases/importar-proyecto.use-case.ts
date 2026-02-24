import { IProyectoRepository } from "../ports/repositories/proyecto.repository.port.js";
import { ICampoPersonalizadoRepository } from "../ports/repositories/campo-personalizado.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { IValorCampoBeneficiarioRepository } from "../ports/repositories/valor-campo-beneficiario.repository.port.js";
import { ImportarProyectoDTO } from "../../application/dtos/importar-proyecto.dto.js";
import { ImportarResponse } from "../../application/inputs/importar-proyecto.inputs.js";
import { EstadoProyecto, Proyecto } from "../entities/proyecto.entity.js";
import {
  CampoPersonalizado,
  TipoDato,
  TipoProceso,
} from "../entities/campo-personalizado.entity.js";
import {
  Beneficiario,
  FaseBeneficiario,
} from "../entities/beneficiario.entity.js";
import { ValorCampoBeneficiario } from "../entities/valor-campo-beneficiario.entity.js";
import { IEventEmitterService } from "../ports/services/event-emitter.service.port.js";

export class ImportarProyectoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
    private readonly valorcampoRepository: IValorCampoBeneficiarioRepository,
    private readonly eventEmitter: IEventEmitterService,
  ) {}

  async ejecutar(
    dto: ImportarProyectoDTO,
    usuarioId: string,
  ): Promise<ImportarResponse> {
    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 10,
      message: "Creando Proyecto",
      fase: "Proyecto",
    });
    const proyecto = new Proyecto({
      id: "",
      nombre: dto.nombre,
      estado: EstadoProyecto.FORMULACION,
      totalBeneficiarios: dto.data.length,
      creadoBy: usuarioId,
      fechaCreacion: new Date(),
      fechaActualizacion: new Date(),
    });

    const proyectoCreado =
      await this.proyectoRepository.crearProyecto(proyecto);

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 30,
      message: "Creando Proyecto",
      fase: "Proyecto",
    });
    const campos = dto.columnMappings.map(
      (col, index) =>
        new CampoPersonalizado({
          id: "",
          proyectoId: proyectoCreado.id,
          fase: null,
          nombre: col.fieldName,
          tipoDato: col.dataType as TipoDato,
          esBasico: col.esBasico ?? true,
          defineProceso: col.definesProcess,
          tipoProceso: col.processType as TipoProceso | null,
          numeroEtapa: col.stageNumber,
          orden: index,
          creadoBy: usuarioId,
          fechaCreacion: new Date(),
        }),
    );

    const camposCreados =
      await this.campoPersonalizadoRepository.crearMuchosCampos(campos);

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 60,
      message: "Creando Proyecto",
      fase: "Proyecto",
    });

    // Crear un beneficiario por cada fila del Excel
    const beneficiarios = dto.data.map(
      () =>
        new Beneficiario({
          id: "",
          proyectoId: proyectoCreado.id,
          fase: FaseBeneficiario.FORMULACION,
          modificadoBy: usuarioId,
          fechaCreacion: new Date(),
          fechaActualizacion: new Date(),
        }),
    );

    const beneficiariosCreados =
      await this.beneficiarioRepository.crearMuchosBeneficiarios(beneficiarios);
    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 80,
      message: "Creando Proyecto",
      fase: "Proyecto",
    });

    const valores: ValorCampoBeneficiario[] = [];
    beneficiariosCreados.forEach((beneficiario, rowIndex) => {
      const fila = dto.data[rowIndex];
      camposCreados.forEach((campo) => {
        const mapping = dto.columnMappings.find(
          (m) => m.fieldName === campo.nombre,
        );
        if (mapping) {
          const valorExcel = fila[mapping.excelColumn];
          valores.push(
            new ValorCampoBeneficiario({
              id: "",
              campoId: campo.id,
              beneficiarioId: beneficiario.id,
              valor: valorExcel != null ? String(valorExcel) : "",
              modificadoBy: usuarioId,
              fechaCreacion: new Date(),
              fechaActualizacion: new Date(),
            }),
          );
        }
      });
    });

    await this.valorcampoRepository.crearMuchosValores(valores);
    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 100,
      message: "Proyecto Creado",
      fase: "Proyecto",
    });
    return {
      idProyecto: proyectoCreado.id,
    };
  }
}
