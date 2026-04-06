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
   * Puede crear campos nuevos si vienen en el mapping y no existen aún.
   * Nunca modifica la configuración de columnas existentes.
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

    // Mapa de columnas existentes por nombre normalizado
    const camposExistentesPorNombre = new Map(
      camposExistentes.map((c) => [this.normalizarNombreColumna(c.nombre), c]),
    );

    // Validación defensiva: si el mapping intenta "redefinir" una columna existente,
    // rechazamos para evitar sobrescrituras silenciosas de tipo/configuración.
    const conflictos = dto.columnMappings
      .map((mapping) => {
        const existente = camposExistentesPorNombre.get(
          this.normalizarNombreColumna(mapping.fieldName),
        );
        if (!existente) return null;

        const conflictosCampo: string[] = [];

        if (this.normalizarTipoDato(mapping.dataType) !== existente.tipoDato) {
          conflictosCampo.push(
            `tipoDato esperado=${existente.tipoDato}, recibido=${mapping.dataType}`,
          );
        }

        if ((mapping.esIdentificador ?? false) !== existente.esIdentificador) {
          conflictosCampo.push(
            `esIdentificador esperado=${existente.esIdentificador}, recibido=${mapping.esIdentificador ?? false}`,
          );
        }

        if (mapping.definesProcess !== existente.defineProceso) {
          conflictosCampo.push(
            `defineProceso esperado=${existente.defineProceso}, recibido=${mapping.definesProcess}`,
          );
        }

        if ((mapping.processType ?? null) !== (existente.tipoProceso ?? null)) {
          conflictosCampo.push(
            `tipoProceso esperado=${existente.tipoProceso ?? null}, recibido=${mapping.processType ?? null}`,
          );
        }

        if ((mapping.stageNumber ?? null) !== (existente.numeroEtapa ?? null)) {
          conflictosCampo.push(
            `numeroEtapa esperado=${existente.numeroEtapa ?? null}, recibido=${mapping.stageNumber ?? null}`,
          );
        }

        if (
          mapping.esBasico !== undefined &&
          mapping.esBasico !== existente.esBasico
        ) {
          conflictosCampo.push(
            `esBasico esperado=${existente.esBasico}, recibido=${mapping.esBasico}`,
          );
        }

        if (conflictosCampo.length === 0) return null;

        return {
          columna: existente.nombre,
          detalle: conflictosCampo.join(" | "),
        };
      })
      .filter((c): c is { columna: string; detalle: string } => c !== null);

    if (conflictos.length > 0) {
      const preview = conflictos
        .slice(0, 3)
        .map((c) => `${c.columna} (${c.detalle})`)
        .join("; ");

      throw new Error(
        `La importación intenta modificar configuración de columnas existentes. ` +
          `Ajuste el mapeo para respetar la estructura actual del proyecto. Conflictos: ${preview}`,
      );
    }

    // Crear columnas nuevas (las que no existan aún en el proyecto)
    const mappingsNuevos = dto.columnMappings.filter(
      (mapping) =>
        !camposExistentesPorNombre.has(
          this.normalizarNombreColumna(mapping.fieldName),
        ),
    );

    let camposCreadosNuevos: CampoPersonalizado[] = [];
    if (mappingsNuevos.length > 0) {
      const maxOrden = await this.campoPersonalizadoRepository.obtenerMaxOrden(proyectoId);
      const nuevosCampos = mappingsNuevos.map(
        (mapping, index) =>
          new CampoPersonalizado({
            id: "",
            proyectoId,
            fase: (mapping.fase ?? 'FORMULACION') as FaseBeneficiario,
            nombre: mapping.fieldName,
            tipoDato: this.normalizarTipoDato(mapping.dataType) as TipoDato,
            opciones: [],
            // Regla de negocio:
            // En modo "agregar beneficiarios a proyecto existente",
            // toda columna NUEVA debe guardarse como no básica.
            esBasico: false,
            esIdentificador: false,
            defineProceso: mapping.definesProcess,
            tipoProceso: mapping.processType as TipoProceso | null,
            numeroEtapa: mapping.stageNumber,
            orden: maxOrden + index + 1,
            creadoBy: usuarioId,
            fechaCreacion: new Date(),
          }),
      );

      camposCreadosNuevos = await this.campoPersonalizadoRepository.crearMuchosCampos(
        nuevosCampos,
      );
    }

    const todosLosCampos = [...camposExistentes, ...camposCreadosNuevos];

    // Determinar columna Excel del identificador usando mapping (si existe)
    const mappingIdentificador =
      dto.columnMappings.find(
        (m) =>
          this.normalizarNombreColumna(m.fieldName) ===
          this.normalizarNombreColumna(campoIdentificador.nombre),
      ) || dto.columnMappings.find((m) => m.esIdentificador === true);

    const columnaExcelIdentificador = mappingIdentificador?.excelColumn;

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

    // Separar filas nuevas de duplicadas
    const filasNuevas: Record<string, unknown>[] = [];
    const filasDuplicadas: { fila: Record<string, unknown>; valorId: string }[] = [];

    for (const fila of dto.data) {
      // Buscar el valor del identificador en esta fila (case-insensitive)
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

    // Crear valores usando campos existentes + columnas nuevas creadas
    const mappingPorNombreCampo = new Map(
      dto.columnMappings.map((m) => [
        this.normalizarNombreColumna(m.fieldName),
        m,
      ]),
    );

    const valores: ValorCampoBeneficiario[] = [];
    beneficiariosCreados.forEach((beneficiario, rowIndex) => {
      const fila = filasNuevas[rowIndex];

      // Crear mapa case-insensitive de las keys de la fila
      const filaKeysLower = new Map<string, string>();
      Object.keys(fila).forEach((key) => {
        filaKeysLower.set(key.toLowerCase(), key);
      });

      // Usar todos los campos del proyecto (existentes + nuevos)
      todosLosCampos.forEach((campo) => {
        const mapping = mappingPorNombreCampo.get(
          this.normalizarNombreColumna(campo.nombre),
        );

        // Prioridad: excelColumn del mapping; fallback al nombre del campo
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
          fase: (col.fase ?? 'FORMULACION') as FaseBeneficiario,
          nombre: col.fieldName,
          tipoDato: col.dataType as TipoDato,
          opciones: [],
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
