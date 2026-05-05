import { TipoDato } from "../../domain/entities/campo-personalizado.entity.js";

export interface PreviewTipoCampoResponse {
  currentDataType: TipoDato;
  nextDataType: TipoDato;
  totalWithValue: number;
  compatibleCount: number;
  incompatibleCount: number;
  incompatibleSamples: string[];
  willClearIncompatibleValues: boolean;
}

export class PreviewTipoCampoDTO {
  proyectoId: string;
  campoId: string;
  nextDataType: TipoDato;
  listOptions: string[] | null;

  constructor(
    proyectoId: string,
    campoId: string,
    nextDataType: TipoDato,
    listOptions: string[] | null,
  ) {
    this.proyectoId = proyectoId;
    this.campoId = campoId;
    this.nextDataType = nextDataType;
    this.listOptions = listOptions;
  }

  static validar(body: unknown): PreviewTipoCampoDTO {
    if (!body || typeof body !== "object") {
      throw new Error("El body es requerido");
    }

    const { proyectoId, campoId, nextDataType, listOptions } = body as Record<string, unknown>;

    if (!proyectoId || typeof proyectoId !== "string") {
      throw new Error("proyectoId es requerido y debe ser string");
    }
    if (!campoId || typeof campoId !== "string") {
      throw new Error("campoId es requerido y debe ser string");
    }
    if (!nextDataType || typeof nextDataType !== "string") {
      throw new Error("nextDataType es requerido y debe ser string");
    }

    const tiposValidos = Object.values(TipoDato);
    if (!tiposValidos.includes(nextDataType as TipoDato)) {
      throw new Error(`nextDataType debe ser uno de: ${tiposValidos.join(", ")}`);
    }

    let listOptionsFinal: string[] | null = null;
    if (listOptions !== undefined && listOptions !== null) {
      if (!Array.isArray(listOptions)) {
        throw new Error("listOptions debe ser un array");
      }
      listOptionsFinal = (listOptions as unknown[]).map((o, i) => {
        if (typeof o !== "string" || (o as string).trim().length === 0) {
          throw new Error(`listOptions[${i}] debe ser un string no vacío`);
        }
        return (o as string).trim();
      });
    }

    return new PreviewTipoCampoDTO(
      proyectoId,
      campoId,
      nextDataType as TipoDato,
      listOptionsFinal,
    );
  }
}
