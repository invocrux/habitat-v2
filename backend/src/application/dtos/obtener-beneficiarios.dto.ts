import { FaseBeneficiario } from "../../domain/entities/beneficiario.entity.js";

export class ObtenerBeneficiariosDTO {
  proyectoId: string;
  fase: FaseBeneficiario;
  filtros: Record<string, string[]>;
  page: number;
  limit: number;
  search?: string;

  constructor(
    proyectoId: string,
    fase: FaseBeneficiario,
    filtros?: Record<string, string[]>,
    page?: number,
    limit?: number,
    search?: string,
  ) {
    this.proyectoId = proyectoId;
    this.fase = fase;
    this.filtros = filtros ?? {};
    this.page = page ?? 1;
    this.limit = limit ?? 100;
    this.search = search;
  }

  static validar(body: unknown): ObtenerBeneficiariosDTO {
    if (!body || typeof body !== "object") {
      throw new Error("El body es requerido");
    }

    const { proyectoId, fase, filtros, page, limit, search } = body as Record<string, unknown>;

    if (!proyectoId || typeof proyectoId !== "string") {
      throw new Error("proyectoId es requerido y debe ser string");
    }

    if (!fase || typeof fase !== "string") {
      throw new Error("fase es requerida y debe ser string");
    }

    const fasesValidas = Object.values(FaseBeneficiario);
    if (!fasesValidas.includes(fase as FaseBeneficiario)) {
      throw new Error(`fase debe ser una de: ${fasesValidas.join(", ")}`);
    }

    // Validar filtros si viene
    let filtrosValidados: Record<string, string[]> = {};
    if (filtros !== undefined) {
      if (typeof filtros !== "object" || filtros === null) {
        throw new Error("filtros debe ser un objeto");
      }
      
      for (const [key, value] of Object.entries(filtros)) {
        if (!Array.isArray(value)) {
          throw new Error(`filtros.${key} debe ser un array`);
        }
        if (!value.every((v) => typeof v === "string")) {
          throw new Error(`filtros.${key} debe contener solo strings`);
        }
        filtrosValidados[key] = value;
      }
    }

    // Validar page y limit
    const pageNum = page !== undefined ? Number(page) : 1;
    const limitNum = limit !== undefined ? Number(limit) : 100;

    if (isNaN(pageNum) || pageNum < 1) {
      throw new Error("page debe ser un número mayor a 0");
    }

    if (isNaN(limitNum) || limitNum < 1 || limitNum > 500) {
      throw new Error("limit debe ser un número entre 1 y 500");
    }

    // Validar search opcional
    const searchStr = search !== undefined && typeof search === "string" && search.trim() !== ""
      ? search.trim()
      : undefined;

    return new ObtenerBeneficiariosDTO(
      proyectoId,
      fase as FaseBeneficiario,
      filtrosValidados,
      pageNum,
      limitNum,
      searchStr,
    );
  }
}
