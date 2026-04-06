import { FaseBeneficiario } from "../../domain/entities/beneficiario.entity.js";
import { TipoDato, TipoProceso } from "../../domain/entities/campo-personalizado.entity.js";

export class AgregarCampoDTO {
  proyectoId: string;
  fase: FaseBeneficiario;
  fieldName: string;
  dataType: TipoDato;
  defaultValue: string | null;
  listOptions: string[] | null;
  definesProcess: boolean;
  processType: TipoProceso | null;
  stageNumber: number | null;
  displacedField: { fieldName: string; newStageNumber: number } | null;

  constructor(
    proyectoId: string,
    fase: FaseBeneficiario,
    fieldName: string,
    dataType: TipoDato,
    defaultValue: string | null,
    listOptions: string[] | null,
    definesProcess: boolean,
    processType: TipoProceso | null,
    stageNumber: number | null,
    displacedField: { fieldName: string; newStageNumber: number } | null,
  ) {
    this.proyectoId = proyectoId;
    this.fase = fase;
    this.fieldName = fieldName;
    this.dataType = dataType;
    this.defaultValue = defaultValue;
    this.listOptions = listOptions;
    this.definesProcess = definesProcess;
    this.processType = processType;
    this.stageNumber = stageNumber;
    this.displacedField = displacedField;
  }

  static validar(body: unknown): AgregarCampoDTO {
    if (!body || typeof body !== "object") {
      throw new Error("El body es requerido");
    }

    const {
      proyectoId,
      fase,
      fieldName,
      dataType,
      defaultValue,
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

    // Validar fase
    if (!fase || typeof fase !== "string") {
      throw new Error("fase es requerida y debe ser string");
    }

    const fasesValidas = Object.values(FaseBeneficiario);
    if (!fasesValidas.includes(fase as FaseBeneficiario)) {
      throw new Error(`fase debe ser una de: ${fasesValidas.join(", ")}`);
    }

    // Validar fieldName
    if (!fieldName || typeof fieldName !== "string") {
      throw new Error("fieldName es requerido y debe ser string");
    }

    if (fieldName.trim().length === 0) {
      throw new Error("fieldName no puede estar vacío");
    }

    // Validar dataType
    if (!dataType || typeof dataType !== "string") {
      throw new Error("dataType es requerido y debe ser string");
    }

    const tiposValidos = Object.values(TipoDato);
    if (!tiposValidos.includes(dataType as TipoDato)) {
      throw new Error(`dataType debe ser uno de: ${tiposValidos.join(", ")}`);
    }

    // Validar defaultValue (opcional)
    const defaultValueFinal = defaultValue !== undefined && defaultValue !== null
      ? String(defaultValue)
      : null;

    // Validar listOptions (requerido y no vacío si dataType === LIST)
    let listOptionsFinal: string[] | null = null;
    if (dataType === TipoDato.LIST) {
      if (!Array.isArray(listOptions) || listOptions.length === 0) {
        throw new Error("listOptions es requerido y debe tener al menos una opción cuando dataType es LIST");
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

    return new AgregarCampoDTO(
      proyectoId,
      fase as FaseBeneficiario,
      fieldName.trim(),
      dataType as TipoDato,
      defaultValueFinal,
      listOptionsFinal,
      definesProcessFinal,
      processTypeFinal,
      stageNumberFinal,
      displacedFieldFinal,
    );
  }
}

export interface AgregarCampoResponse {
  id: string;
  fieldName: string;
}
