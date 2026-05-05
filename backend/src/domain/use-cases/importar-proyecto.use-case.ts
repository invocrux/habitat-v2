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
  SeccionCampo,
} from "../entities/campo-personalizado.entity.js";
import {
  Beneficiario,
  FaseBeneficiario,
} from "../entities/beneficiario.entity.js";
import { ValorCampoBeneficiario } from "../entities/valor-campo-beneficiario.entity.js";
import { IEventEmitterService } from "../ports/services/event-emitter.service.port.js";
import { IHistorialService } from "../ports/services/historial.service.port.js";
import { TipoEventoHistorial } from "../entities/historial-beneficiario.entity.js";
import { IAuditBeneficiarioRepository } from "../ports/repositories/audit-beneficiario.repository.port.js";
import { TipoEventoAudit } from "../entities/audit-beneficiario.entity.js";

export class ImportarProyectoUseCase {
  constructor(
    private readonly proyectoRepository: IProyectoRepository,
    private readonly campoPersonalizadoRepository: ICampoPersonalizadoRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
    private readonly valorcampoRepository: IValorCampoBeneficiarioRepository,
    private readonly eventEmitter: IEventEmitterService,
    private readonly historialService: IHistorialService,
    private readonly auditRepository?: IAuditBeneficiarioRepository,
  ) {}

  private normalizarNombreColumna(nombre: string): string {
    return String(nombre ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[_-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  private normalizarTipoDato(tipo: string): string {
    const t = String(tipo ?? "").trim().toUpperCase();
    if (t === "STRING" || t === "TEXT") return TipoDato.TEXTO;
    if (t === "INT" || t === "INTEGER" || t === "NUMBER") return TipoDato.NUMERO;
    if (t === "DATE" || t === "DATETIME" || t === "TIMESTAMP") return TipoDato.FECHA;
    if (t === "BOOL" || t === "BOOLEANO") return TipoDato.BOOLEAN;
    return t;
  }

  private filaTieneDatos(row: Record<string, unknown>): boolean {
    return Object.entries(row).some(([key, value]) => {
      if (key === "_rowIndex") return false;
      if (value === null || value === undefined) return false;
      if (typeof value === "string") return value.trim().length > 0;
      return true;
    });
  }

  private filtrarFilasVacias(rows: Record<string, unknown>[]): Record<string, unknown>[] {
    return rows.filter((row) => this.filaTieneDatos(row));
  }

  async ejecutar(
    dto: ImportarProyectoDTO,
    usuarioId: string,
  ): Promise<ImportarResponse> {
    dto.data = this.filtrarFilasVacias(dto.data);

    // Si viene proyectoId, agregar beneficiarios a proyecto existente
    if (dto.proyectoId) {
      return this.agregarBeneficiarios(dto, usuarioId);
    }
    
    // Si no viene proyectoId, crear proyecto nuevo
    return this.crearProyectoNuevo(dto, usuarioId);
  }

  /**
   * Agrega beneficiarios a un proyecto existente.
   * Puede crear campos nuevos si vienen en el mapping y no existen aún.
   * Nunca modifica la configuración de columnas existentes.
   * Maneja duplicados según duplicateAction: MOVER (mueve a fase actual y actualiza datos) o OMITIR (los salta).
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

    // Fase destino para la importación
    const faseActual = (dto.fase ?? 'FORMULACION') as FaseBeneficiario;

    // Columnas "reutilizables" para la fase actual:
    //   - globales (esIdentificador o esBasico) → reutilizar siempre
    //   - propias de la fase actual → reutilizar siempre
    //   - de otra fase → NO reutilizar: deben duplicarse en faseActual
    const camposReutilizables = camposExistentes.filter(
      (c) => c.esIdentificador || c.esBasico || c.fase === faseActual,
    );

    const camposReutilizablesPorNombre = new Map(
      camposReutilizables.map((c) => [c.nombre, c]),
    );

    // Columnas del Excel que existen en OTRAS fases (no son reutilizables) → duplicar
    const camposOtrasFasePorNombre = new Map(
      camposExistentes
        .filter((c) => !c.esIdentificador && !c.esBasico && c.fase !== faseActual)
        .map((c) => [c.nombre, c]),
    );

    // Mappings que necesitan columna nueva en faseActual:
    //   - no existen en reutilizables (globales + propios de faseActual)
    const mappingsNuevos = dto.columnMappings.filter(
      (mapping) => !camposReutilizablesPorNombre.has(mapping.fieldName),
    );

    let camposCreadosNuevos: CampoPersonalizado[] = [];
    if (mappingsNuevos.length > 0) {
      const maxOrden = await this.campoPersonalizadoRepository.obtenerMaxOrden(proyectoId);
      const nuevosCampos = mappingsNuevos.map(
        (mapping, index) => {
          // Si el campo existe en otra fase, duplicar su tipo; si no, usar el tipo del mapping
          const campoOtraFase = camposOtrasFasePorNombre.get(mapping.fieldName);
          return new CampoPersonalizado({
            id: "",
            proyectoId,
            fase: faseActual,
            nombre: mapping.fieldName,
            tipoDato: campoOtraFase
              ? campoOtraFase.tipoDato
              : (this.normalizarTipoDato(mapping.dataType) as TipoDato),
            opciones: campoOtraFase ? [...campoOtraFase.opciones] : [],
            esBasico: false,
            esIdentificador: false,
            defineProceso: false,
            tipoProceso: null,
            numeroEtapa: null,
            orden: maxOrden + index + 1,
            seccion: SeccionCampo.VISIBLE_FASE,
            creadoBy: usuarioId,
            fechaCreacion: new Date(),
            faseConfigurada: false,
          });
        },
      );

      camposCreadosNuevos = await this.campoPersonalizadoRepository.crearMuchosCampos(
        nuevosCampos,
      );
    }

    // todosLosCampos para asignación de valores: solo reutilizables + nuevos creados en faseActual
    // Excluimos deliberadamente los campos de otras fases para no pisar sus valores con datos de esta fase
    const todosLosCampos = [...camposReutilizables, ...camposCreadosNuevos];

    // Determinar columna Excel del identificador usando mapping (si existe)
    const mappingIdentificador =
      dto.columnMappings.find(
        (m) => m.fieldName === campoIdentificador.nombre,
      ) || dto.columnMappings.find((m) => m.esIdentificador === true);

    const columnaExcelIdentificador = mappingIdentificador?.excelColumn;

    this.eventEmitter.emitirProgresoImportacion(usuarioId, {
      progress: 20,
      message: "Verificando duplicados...",
      fase: "Validación",
    });

    // Obtener valores existentes del campo identificador con fase
    const valoresConFase = await this.valorcampoRepository.obtenerValoresConFasePorCampo(
      campoIdentificador.id
    );
    // Mapa de valor (normalizado) -> { beneficiarioId, fase } para lookup
    const valoresPorIdentificador = await this.valorcampoRepository.obtenerBeneficiarioIdsPorValoresCampo(
      campoIdentificador.id,
      valoresConFase.map((v) => v.value),
    );
    const existentesSet = new Set(valoresConFase.map((v) => v.value));

    // Separar filas nuevas de duplicadas
    const filasNuevas: Record<string, unknown>[] = [];
    const filasDuplicadas: { fila: Record<string, unknown>; valorId: string; beneficiarioId: string }[] = [];

    for (const fila of dto.data) {
      let valorIdentificador: string | null = null;
      const filaKeysLower = new Map<string, string>();
      Object.keys(fila).forEach((key) => {
        filaKeysLower.set(key.toLowerCase(), key);
      });

      // 1) Prioridad: excelColumn del mapping del identificador
      if (columnaExcelIdentificador) {
        const realKey = filaKeysLower.get(columnaExcelIdentificador.toLowerCase());
        const val = realKey ? fila[realKey] : null;
        valorIdentificador = val != null ? String(val).toLowerCase().trim() : null;
      }

      // 2) Fallback: nombre del campo identificador existente
      if (!valorIdentificador) {
        const identificadorNombreLower = campoIdentificador.nombre.toLowerCase();
        for (const key of Object.keys(fila)) {
          if (key.toLowerCase() === identificadorNombreLower) {
            const val = fila[key];
            valorIdentificador = val != null ? String(val).toLowerCase().trim() : null;
            break;
          }
        }
      }

      if (valorIdentificador && existentesSet.has(valorIdentificador)) {
        const beneficiarioId = valoresPorIdentificador.get(valorIdentificador);
        filasDuplicadas.push({ fila, valorId: valorIdentificador, beneficiarioId: beneficiarioId ?? "" });
      } else {
        filasNuevas.push(fila);
        if (valorIdentificador) {
          existentesSet.add(valorIdentificador);
        }
      }
    }

    // La fase destino es faseActual (ya calculada arriba)
    const faseDestino = faseActual;

    // Manejar duplicados según la acción
    if (filasDuplicadas.length > 0) {
      const accion = dto.duplicateAction ?? 'OMITIR';

      if (accion === 'MOVER') {
        this.eventEmitter.emitirProgresoImportacion(usuarioId, {
          progress: 30,
          message: `Moviendo ${filasDuplicadas.length} duplicados a fase ${faseDestino}...`,
          fase: "Duplicados",
        });

        // Mover beneficiarios duplicados a la fase destino
        const beneficiarioIdsDuplicados = filasDuplicadas
          .map((d) => d.beneficiarioId)
          .filter((id) => !!id);

        if (beneficiarioIdsDuplicados.length > 0) {
          await this.beneficiarioRepository.cambiarFase(
            beneficiarioIdsDuplicados,
            faseDestino,
            usuarioId,
          );
        }

        // Actualizar datos de los duplicados desde el Excel
        const mappingPorNombreCampoLiteral = new Map(
          dto.columnMappings.map((m) => [m.fieldName, m]),
        );

        const celdasActualizar: Array<{ beneficiarioId: string; campoId: string; valor: string }> = [];

        for (const duplicado of filasDuplicadas) {
          if (!duplicado.beneficiarioId) continue;
          const filaKeysLower = new Map<string, string>();
          Object.keys(duplicado.fila).forEach((key) => {
            filaKeysLower.set(key.toLowerCase(), key);
          });

          for (const campo of todosLosCampos) {
            const mapping = mappingPorNombreCampoLiteral.get(campo.nombre);
            const realKey =
              (mapping && filaKeysLower.get(mapping.excelColumn.toLowerCase())) ||
              filaKeysLower.get(campo.nombre.toLowerCase());
            if (!realKey) continue;
            const valorExcel = duplicado.fila[realKey];
            celdasActualizar.push({
              beneficiarioId: duplicado.beneficiarioId,
              campoId: campo.id,
              valor: valorExcel != null ? String(valorExcel) : "",
            });
          }
        }

        if (celdasActualizar.length > 0) {
          await this.valorcampoRepository.actualizarCeldasBatch(celdasActualizar, usuarioId);
        }

        // Registrar historial: cambio de fase + edición de datos para cada duplicado movido
        if (beneficiarioIdsDuplicados.length > 0) {
          await this.historialService.registrarEventosBulk({
            beneficiarioIds: beneficiarioIdsDuplicados,
            tipoEvento: TipoEventoHistorial.CAMBIO_FASE,
            descripcion: `Beneficiario movido a fase ${faseDestino} por importación (duplicado)`,
            usuarioId,
            metadata: { origen: "importacion", faseDestino },
          });

          // Nuevo audit: CAMBIO_FASE por importación para cada duplicado movido
          if (this.auditRepository) {
            try {
              const auditInputs = await Promise.all(
                beneficiarioIdsDuplicados.map(async (beneficiarioId) => {
                  const subject = await this.auditRepository!.obtenerOCrearSubject(
                    proyectoId,
                    beneficiarioId,
                  );
                  return {
                    auditSubjectId: subject.id,
                    proyectoId,
                    eventType: TipoEventoAudit.CAMBIO_FASE,
                    source: "IMPORTACION" as const,
                    summary: `Movido a fase ${faseDestino} por importación (duplicado)`,
                    changes: [
                      {
                        fieldKey: "fase",
                        fieldLabel: "Fase",
                        before: null as string | null,
                        after: faseDestino,
                      },
                    ],
                    context: { origen: "importacion", faseDestino },
                    actorUserId: usuarioId,
                  };
                }),
              );
              await this.auditRepository.registrarEventosBulk(auditInputs);
            } catch (e) {
              console.error("[ImportarProyecto] Error audit CAMBIO_FASE duplicados:", e);
            }
          }
        }
      }
      // Si OMITIR: simplemente no hacemos nada con los duplicados (ya están en filasNuevas excluidos)
    }

    // Si no hay filas nuevas y era OMITIR y había solo duplicados: es válido
    if (filasNuevas.length === 0 && (dto.duplicateAction === 'OMITIR' || !dto.duplicateAction) && filasDuplicadas.length === 0) {
      throw new Error("No hay beneficiarios nuevos para importar. Todos ya existen en el proyecto.");
    }

    if (filasNuevas.length === 0 && filasDuplicadas.length > 0 && (dto.duplicateAction === 'MOVER')) {
      // Solo había duplicados y se movieron — retornar
      this.eventEmitter.emitirProgresoImportacion(usuarioId, {
        progress: 100,
        message: `${filasDuplicadas.length} duplicados movidos a ${faseDestino}`,
        fase: "Completado",
      });
      return { idProyecto: proyectoId };
    }

    if (filasNuevas.length > 0) {
      this.eventEmitter.emitirProgresoImportacion(usuarioId, {
        progress: 40,
        message: `Creando ${filasNuevas.length} beneficiarios...`,
        fase: "Beneficiarios",
      });

      // Crear beneficiarios nuevos
      const beneficiarios = filasNuevas.map(
        () =>
          new Beneficiario({
            id: "",
            proyectoId,
            fase: faseDestino,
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

      // Crear valores usando campos existentes + columnas nuevas creadas
      const mappingPorNombreCampoLiteral = new Map(
        dto.columnMappings.map((m) => [m.fieldName, m]),
      );

      const valores: ValorCampoBeneficiario[] = [];
      beneficiariosCreados.forEach((beneficiario, rowIndex) => {
        const fila = filasNuevas[rowIndex];

        const filaKeysLower = new Map<string, string>();
        Object.keys(fila).forEach((key) => {
          filaKeysLower.set(key.toLowerCase(), key);
        });

        todosLosCampos.forEach((campo) => {
          const mapping = mappingPorNombreCampoLiteral.get(campo.nombre);

          const realKey =
            (mapping && filaKeysLower.get(mapping.excelColumn.toLowerCase())) ||
            filaKeysLower.get(campo.nombre.toLowerCase());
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

      // Nuevo audit: CREACION para cada beneficiario nuevo importado
      if (this.auditRepository && beneficiariosCreados.length > 0) {
        try {
          // Build identifier map from values we just created
          const identifierCampoId = campoIdentificador.id;
          const mappingIdent = dto.columnMappings.find(
            (m) => m.fieldName === campoIdentificador.nombre,
          ) || dto.columnMappings.find((m) => m.esIdentificador === true);

          const auditInputs = await Promise.all(
            beneficiariosCreados.map(async (beneficiario, rowIndex) => {
              const fila = filasNuevas[rowIndex];
              const filaKeysLower = new Map<string, string>();
              Object.keys(fila).forEach((k) => filaKeysLower.set(k.toLowerCase(), k));

              let identifierValor: string | null = null;
              if (mappingIdent) {
                const realKey = filaKeysLower.get(mappingIdent.excelColumn.toLowerCase());
                identifierValor = realKey ? String(fila[realKey] ?? "").trim() || null : null;
              }
              if (!identifierValor) {
                const realKey = filaKeysLower.get(campoIdentificador.nombre.toLowerCase());
                identifierValor = realKey ? String(fila[realKey] ?? "").trim() || null : null;
              }

              const subject = await this.auditRepository!.obtenerOCrearSubject(
                proyectoId,
                beneficiario.id,
                identifierValor,
                identifierValor,
              );
              return {
                auditSubjectId: subject.id,
                proyectoId,
                eventType: TipoEventoAudit.IMPORTACION,
                source: "IMPORTACION" as const,
                summary: `Beneficiario creado por importación en fase ${faseDestino}`,
                context: { faseDestino, origen: "importacion" },
                actorUserId: usuarioId,
              };
            }),
          );
          await this.auditRepository.registrarEventosBulk(auditInputs);
        } catch (e) {
          console.error("[ImportarProyecto] Error audit CREACION nuevos:", e);
        }
      }

      // Actualizar contador de beneficiarios del proyecto
      await this.proyectoRepository.actualizarTotalBeneficiarios(
        proyectoId,
        proyecto.totalBeneficiarios + filasNuevas.length,
      );
    }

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

    // En nuevo proyecto: todos los campos con defaults automáticos
    // fieldName = literal header, esBasico=false, esIdentificador=false, definesProcess=false, fase=FORMULACION
    const campos = dto.columnMappings.map(
      (col, index) =>
        new CampoPersonalizado({
          id: "",
          proyectoId: proyectoCreado.id,
          fase: FaseBeneficiario.FORMULACION,
          nombre: col.fieldName,
          tipoDato: (this.normalizarTipoDato(col.dataType)) as TipoDato,
          opciones: [],
          esBasico: false,
          esIdentificador: false,
          defineProceso: false,
          tipoProceso: null,
          numeroEtapa: null,
          orden: index,
          seccion: SeccionCampo.SIN_CLASIFICAR,
          creadoBy: usuarioId,
          fechaCreacion: new Date(),
          faseConfigurada: false,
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

    // Nuevo audit: CREACION para cada beneficiario del proyecto nuevo
    if (this.auditRepository && beneficiariosCreados.length > 0) {
      try {
        const campoIdentificadorNuevo = camposCreados.find((c) => c.esIdentificador);
        const mappingIdent = campoIdentificadorNuevo
          ? dto.columnMappings.find((m) => m.fieldName === campoIdentificadorNuevo.nombre)
          : undefined;

        const auditInputs = await Promise.all(
          beneficiariosCreados.map(async (beneficiario, rowIndex) => {
            const fila = dto.data[rowIndex];
            const filaKeysLower = new Map<string, string>();
            Object.keys(fila).forEach((k) => filaKeysLower.set(k.toLowerCase(), k));

            let identifierValor: string | null = null;
            if (mappingIdent) {
              const realKey = filaKeysLower.get(mappingIdent.excelColumn.toLowerCase());
              identifierValor = realKey ? String(fila[realKey] ?? "").trim() || null : null;
            }

            const subject = await this.auditRepository!.obtenerOCrearSubject(
              proyectoCreado.id,
              beneficiario.id,
              identifierValor,
              identifierValor,
            );
            return {
              auditSubjectId: subject.id,
              proyectoId: proyectoCreado.id,
              eventType: TipoEventoAudit.IMPORTACION,
              source: "IMPORTACION" as const,
              summary: `Beneficiario creado en proyecto nuevo por importación`,
              context: { origen: "importacion_proyecto_nuevo" },
              actorUserId: usuarioId,
            };
          }),
        );
        await this.auditRepository.registrarEventosBulk(auditInputs);
      } catch (e) {
        console.error("[ImportarProyecto] Error audit CREACION nuevo proyecto:", e);
      }
    }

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
