import { TipoDato } from "../../domain/entities/campo-personalizado.entity.js";

export interface ConfigurarCampoResponse {
  id: string;
  fieldName: string;
  dataType: TipoDato;
  clearedCount: number;
}

export class ConfigurarCampoDTO {
  proyectoId: string;
  campoId: string;
  fieldName: string;
  dataType: TipoDato;
  listOptions: string[] | null;
  clearIncompatibleValues: boolean;

  constructor(
    proyectoId: string,
    campoId: string,
    fieldName: string,
    dataType: TipoDato,
    listOptions: string[] | null,
    clearIncompatibleValues: boolean,
  ) {
    this.proyectoId = proyectoId;
    this.campoId = campoId;
    this.fieldName = fieldName;
    this.dataType = dataType;
    this.listOptions = listOptions;
    this.clearIncompatibleValues = clearIncompatibleValues;
  }

  static validar(body: unknown): ConfigurarCampoDTO {
    if (!body || typeof body !== "object") {
      throw new Error("El body es requerido");
    }

    const { proyectoId, campoId, fieldName, dataType, listOptions, clearIncompatibleValues } =
      body as Record<string, unknown>;

    if (!proyectoId || typeof proyectoId !== "string") {
      throw new Error("proyectoId es requerido y debe ser string");
    }
    if (!campoId || typeof campoId !== "string") {
      throw new Error("campoId es requerido y debe ser string");
    }
    if (!fieldName || typeof fieldName !== "string" || (fieldName as string).trim().length === 0) {
      throw new Error("fieldName es requerido y debe ser un string no vacío");
    }
    if (!dataType || typeof dataType !== "string") {
      throw new Error("dataType es requerido y debe ser string");
    }

    const tiposValidos = Object.values(TipoDato);
    if (!tiposValidos.includes(dataType as TipoDato)) {
      throw new Error(`dataType debe ser uno de: ${tiposValidos.join(", ")}`);
    }

    const dataTypeFinal = dataType as TipoDato;

    let listOptionsFinal: string[] | null = null;
    if (listOptions !== undefined && listOptions !== null) {
      if (!Array.isArray(listOptions) || (listOptions as unknown[]).length === 0) {
        throw new Error("listOptions debe ser un array con al menos una opción");
      }
      listOptionsFinal = (listOptions as unknown[]).map((o, i) => {
        if (typeof o !== "string" || (o as string).trim().length === 0) {
          throw new Error(`listOptions[${i}] debe ser un string no vacío`);
        }
        return (o as string).trim();
      });
    }

    if (dataTypeFinal === TipoDato.LIST && (!listOptionsFinal || listOptionsFinal.length === 0)) {
      throw new Error("listOptions es obligatorio cuando dataType es LIST");
    }

    return new ConfigurarCampoDTO(
      proyectoId,
      campoId,
      (fieldName as string).trim(),
      dataTypeFinal,
      listOptionsFinal,
      clearIncompatibleValues === true,
    );
  }
}
