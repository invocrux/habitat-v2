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
    // Si viene proyectoId, agregar beneficiarios a proyecto existente
    if (dto.proyectoId) {
      return this.agregarBeneficiarios(dto, usuarioId);
    }
    
    // Si no viene proyectoId, crear proyecto nuevo
    return this.crearProyectoNuevo(dto, usuarioId);
  }

  /**
   * Agrega beneficiarios a un proyecto existente.
   * NO crea campos nuevos, usa los campos existentes del proyecto.
   * Valida duplicados usando el campo marcado como identificador.
   */
  private async agregarBeneficiarios(
    dto: ImportarProyectoDTO,
    usuarioId: string,
  ): Promise<ImportarResponse> {
    const proyectoId = dto.proyectoId!;

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 5,
      message: "Validando proyecto...",
      fase: "Validación",
    });

    // Obtener proyecto existente
    const proyecto = await this.proyectoRepository.obtenerPorId(proyectoId);
    if (!proyecto) {
      throw new Error(`Proyecto con ID ${proyectoId} no encontrado`);
    }

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 10,
      message: "Obteniendo campos del proyecto...",
      fase: "Validación",
    });

    // Obtener campos existentes del proyecto
    const camposExistentes = await this.campoPersonalizadoRepository.obtenerCamposPorProyecto(proyectoId);
    
    if (camposExistentes.length === 0) {
      throw new Error("El proyecto no tiene campos definidos");
    }

    // Buscar el campo identificador
    const campoIdentificador = camposExistentes.find((c) => c.esIdentificador);
    
    if (!campoIdentificador) {
      throw new Error(
        "El proyecto no tiene un campo identificador definido. " +
        "Configure un campo como identificador único antes de importar."
      );
    }

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 20,
      message: "Verificando duplicados...",
      fase: "Validación",
    });

    // Obtener valores existentes del campo identificador
    const valoresExistentes = await this.valorcampoRepository.obtenerValoresPorCampo(
      campoIdentificador.id
    );
    const existentesSet = new Set(valoresExistentes);

    // Crear mapa case-insensitive para buscar el campo identificador en los datos del Excel
    const identificadorNombreLower = campoIdentificador.nombre.toLowerCase();

    // Separar filas nuevas de duplicadas
    const filasNuevas: Record<string, unknown>[] = [];
    const filasDuplicadas: { fila: Record<string, unknown>; valorId: string }[] = [];

    for (const fila of dto.data) {
      // Buscar el valor del identificador en esta fila (case-insensitive)
      let valorIdentificador: string | null = null;
      
      for (const key of Object.keys(fila)) {
        if (key.toLowerCase() === identificadorNombreLower) {
          const val = fila[key];
          valorIdentificador = val != null ? String(val).toLowerCase().trim() : null;
          break;
        }
      }

      if (valorIdentificador && existentesSet.has(valorIdentificador)) {
        filasDuplicadas.push({ fila, valorId: valorIdentificador });
      } else {
        filasNuevas.push(fila);
        // Agregar al set para detectar duplicados dentro del mismo archivo
        if (valorIdentificador) {
          existentesSet.add(valorIdentificador);
        }
      }
    }

    // Si hay duplicados, rechazar la importación
    if (filasDuplicadas.length > 0) {
      const duplicadosInfo = filasDuplicadas
        .slice(0, 5) // Mostrar solo los primeros 5
        .map((d) => d.valorId)
        .join(", ");
      
      const mensajeExtra = filasDuplicadas.length > 5 
        ? ` y ${filasDuplicadas.length - 5} más` 
        : "";

      throw new Error(
        `Se encontraron ${filasDuplicadas.length} beneficiarios duplicados. ` +
        `Identificadores ya existentes: ${duplicadosInfo}${mensajeExtra}. ` +
        `Elimine los duplicados del archivo e intente nuevamente.`
      );
    }

    // Si no hay filas nuevas, no hay nada que importar
    if (filasNuevas.length === 0) {
      throw new Error("No hay beneficiarios nuevos para importar. Todos ya existen en el proyecto.");
    }

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 40,
      message: `Creando ${filasNuevas.length} beneficiarios...`,
      fase: "Beneficiarios",
    });

    // Crear beneficiarios (uno por fila nueva)
    const beneficiarios = filasNuevas.map(
      () =>
        new Beneficiario({
          id: "",
          proyectoId,
          fase: FaseBeneficiario.FORMULACION,
          modificadoBy: usuarioId,
          fechaCreacion: new Date(),
          fechaActualizacion: new Date(),
        }),
    );

    const beneficiariosCreados =
      await this.beneficiarioRepository.crearMuchosBeneficiarios(beneficiarios);

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 70,
      message: "Guardando valores...",
      fase: "Valores",
    });

    // Crear valores usando los campos existentes
    const valores: ValorCampoBeneficiario[] = [];
    beneficiariosCreados.forEach((beneficiario, rowIndex) => {
      const fila = filasNuevas[rowIndex];

      // Crear mapa case-insensitive de las keys de la fila
      const filaKeysLower = new Map<string, string>();
      Object.keys(fila).forEach((key) => {
        filaKeysLower.set(key.toLowerCase(), key);
      });

      // Usar campos existentes (NO los mappings del DTO)
      camposExistentes.forEach((campo) => {
        // Buscar la key real usando match case-insensitive con el nombre del campo
        const realKey = filaKeysLower.get(campo.nombre.toLowerCase());
        const valorExcel = realKey ? fila[realKey] : undefined;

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
      });
    });

    await this.valorcampoRepository.crearMuchosValores(valores);

    // Actualizar contador de beneficiarios del proyecto
    await this.proyectoRepository.actualizarTotalBeneficiarios(
      proyectoId,
      proyecto.totalBeneficiarios + filasNuevas.length,
    );

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 100,
      message: `${filasNuevas.length} beneficiarios agregados`,
      fase: "Completado",
    });

    return {
      idProyecto: proyectoId,
    };
  }

  /**
   * Crea un proyecto nuevo con sus campos y beneficiarios.
   */
  private async crearProyectoNuevo(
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
      message: "Creando campos...",
      fase: "Campos",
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
          esIdentificador: col.esIdentificador ?? false,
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
      message: "Creando beneficiarios...",
      fase: "Beneficiarios",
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
      message: "Guardando valores...",
      fase: "Valores",
    });

    const valores: ValorCampoBeneficiario[] = [];
    beneficiariosCreados.forEach((beneficiario, rowIndex) => {
      const fila = dto.data[rowIndex];

      // Crear mapa case-insensitive de las keys de la fila
      const filaKeysLower = new Map<string, string>();
      Object.keys(fila).forEach((key) => {
        filaKeysLower.set(key.toLowerCase(), key);
      });

      camposCreados.forEach((campo) => {
        const mapping = dto.columnMappings.find(
          (m) => m.fieldName === campo.nombre,
        );
        if (mapping) {
          // Buscar la key real usando match case-insensitive
          const realKey = filaKeysLower.get(mapping.excelColumn.toLowerCase());
          const valorExcel = realKey ? fila[realKey] : undefined;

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
