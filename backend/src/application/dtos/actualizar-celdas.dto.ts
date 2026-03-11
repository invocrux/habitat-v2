/**
 * DTO para actualizar celdas editadas desde la tabla del frontend.
 * Recibe un array de cambios donde cada cambio especifica:
 * - beneficiarioId: ID del beneficiario (fila)
 * - cambios: objeto con fieldName -> nuevoValor
 */

export interface CambioCelda {
  beneficiarioId: string;
  cambios: Record<string, string>;
}

export class ActualizarCeldasDTO {
  proyectoId: string;
  celdas: CambioCelda[];

  constructor(proyectoId: string, celdas: CambioCelda[]) {
    this.proyectoId = proyectoId;
    this.celdas = celdas;
  }

  static validar(body: unknown): ActualizarCeldasDTO {
    if (!body || typeof body !== "object") {
      throw new Error("El body es requerido");
    }

    const { proyectoId, celdas } = body as Record<string, unknown>;

    if (!proyectoId || typeof proyectoId !== "string") {
      throw new Error("proyectoId es requerido y debe ser string");
    }

    if (!celdas || !Array.isArray(celdas)) {
      throw new Error("celdas es requerido y debe ser un array");
    }

    if (celdas.length === 0) {
      throw new Error("celdas debe tener al menos un elemento");
    }

    // Validar cada celda
    for (const celda of celdas) {
      if (!celda.beneficiarioId || typeof celda.beneficiarioId !== "string") {
        throw new Error("Cada celda debe tener beneficiarioId como string");
      }
      if (!celda.cambios || typeof celda.cambios !== "object") {
        throw new Error("Cada celda debe tener cambios como objeto");
      }
      if (Object.keys(celda.cambios).length === 0) {
        throw new Error("cambios debe tener al menos un campo");
      }
    }

    return new ActualizarCeldasDTO(
      proyectoId,
      celdas.map((c) => ({
        beneficiarioId: c.beneficiarioId,
        cambios: c.cambios,
      })),
    );
  }
}

export interface ActualizarCeldasResponse {
  updated: number;
  errors: string[];
}
