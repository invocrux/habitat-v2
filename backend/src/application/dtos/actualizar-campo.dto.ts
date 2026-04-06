import { TipoDato, TipoProceso } from "../../domain/entities/campo-personalizado.entity.js";

export interface ActualizarCampoResponse {
  id: string;
  fieldName: string;
}

export class ActualizarCampoDTO {
  proyectoId: string;
  campoId: string;
  fieldName: string;
  listOptions: string[] | null;
  definesProcess: boolean;
  processType: TipoProceso | null;
  stageNumber: number | null;
  displacedField: { fieldName: string; newStageNumber: number } | null;

  constructor(
    proyectoId: string,
    campoId: string,
    fieldName: string,
    listOptions: string[] | null,
    definesProcess: boolean,
    processType: TipoProceso | null,
    stageNumber: number | null,
    displacedField: { fieldName: string; newStageNumber: number } | null,
  ) {
    this.proyectoId = proyectoId;
    this.campoId = campoId;
    this.fieldName = fieldName;
    this.listOptions = listOptions;
    this.definesProcess = definesProcess;
    this.processType = processType;
    this.stageNumber = stageNumber;
    this.displacedField = displacedField;
  }

  static validar(body: unknown): ActualizarCampoDTO {
    if (!body || typeof body !== "object") {
      throw new Error("El body es requerido");
    }

    const {
      proyectoId,
      campoId,
      fieldName,
      listOptions,
      definesProcess,
      processType,
      stageNumber,
      displacedField,
    } = body as Record<string, unknown>;

    // Validar proyectoId
    if (!proyectoId || typeof proyectoId !== "string") {
      throw new Error("proyectoId es requerido y debe ser string");
    }

    // Validar campoId
    if (!campoId || typeof campoId !== "string") {
      throw new Error("campoId es requerido y debe ser string");
    }

    // Validar fieldName
    if (!fieldName || typeof fieldName !== "string") {
      throw new Error("fieldName es requerido y debe ser string");
    }

    if (fieldName.trim().length === 0) {
      throw new Error("fieldName no puede estar vacío");
    }

    // Validar listOptions (opcional en actualización — solo si viene, se valida)
    let listOptionsFinal: string[] | null = null;
    if (listOptions !== undefined && listOptions !== null) {
      if (!Array.isArray(listOptions) || listOptions.length === 0) {
        throw new Error("listOptions debe ser un array con al menos una opción");
      }
      const items = (listOptions as unknown[]).map((o, i) => {
        if (typeof o !== "string" || o.trim().length === 0) {
          throw new Error(`listOptions[${i}] debe ser un string no vacío`);
        }
        return o.trim();
      });
      listOptionsFinal = items;
    }

    // Validar definesProcess
    const definesProcessFinal = definesProcess === true;

    // Validar processType (requerido si definesProcess es true)
    let processTypeFinal: TipoProceso | null = null;
    if (definesProcessFinal) {
      if (!processType || typeof processType !== "string") {
        throw new Error("processType es requerido cuando definesProcess es true");
      }

      const procesosValidos = Object.values(TipoProceso);
      if (!procesosValidos.includes(processType as TipoProceso)) {
        throw new Error(`processType debe ser uno de: ${procesosValidos.join(", ")}`);
      }
      processTypeFinal = processType as TipoProceso;
    }

    // Validar stageNumber (requerido si processType es ETAPA)
    let stageNumberFinal: number | null = null;
    if (processTypeFinal === TipoProceso.ETAPA) {
      if (stageNumber === undefined || stageNumber === null) {
        throw new Error("stageNumber es requerido cuando processType es ETAPA");
      }

      const stageNum = Number(stageNumber);
      if (isNaN(stageNum) || stageNum < 1) {
        throw new Error("stageNumber debe ser un número mayor a 0");
      }
      stageNumberFinal = stageNum;
    }

    // Validar displacedField (opcional)
    let displacedFieldFinal: { fieldName: string; newStageNumber: number } | null = null;
    if (displacedField !== undefined && displacedField !== null) {
      const df = displacedField as Record<string, unknown>;
      if (typeof df.fieldName === "string" && typeof df.newStageNumber === "number" && df.newStageNumber >= 1) {
        displacedFieldFinal = { fieldName: df.fieldName, newStageNumber: df.newStageNumber };
      }
    }

    return new ActualizarCampoDTO(
      proyectoId,
      campoId,
      fieldName.trim(),
      listOptionsFinal,
      definesProcessFinal,
      processTypeFinal,
      stageNumberFinal,
      displacedFieldFinal,
    );
  }
}
