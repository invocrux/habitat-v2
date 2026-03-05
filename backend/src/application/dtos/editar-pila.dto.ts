export class EditarPilaDTO {
  proyectoId: string;
  cedulas: string[];
  columna: string;
  valor: string;

  constructor(
    proyectoId: string,
    cedulas: string[],
    columna: string,
    valor: string,
  ) {
    this.proyectoId = proyectoId;
    this.cedulas = cedulas;
    this.columna = columna;
    this.valor = valor;
  }

  static validar(body: unknown): EditarPilaDTO {
    if (!body || typeof body !== "object") {
      throw new Error("El body es requerido");
    }

    const { proyectoId, cedulas, columna, valor } = body as Record<string, unknown>;

    if (!proyectoId || typeof proyectoId !== "string") {
      throw new Error("proyectoId es requerido y debe ser string");
    }

    if (!cedulas || !Array.isArray(cedulas)) {
      throw new Error("cedulas es requerido y debe ser un array");
    }

    if (cedulas.length === 0) {
      throw new Error("cedulas debe tener al menos un elemento");
    }

    if (!cedulas.every((c) => typeof c === "string")) {
      throw new Error("cedulas debe contener solo strings");
    }

    if (!columna || typeof columna !== "string") {
      throw new Error("columna es requerida y debe ser string");
    }

    if (valor === undefined || valor === null || typeof valor !== "string") {
      throw new Error("valor es requerido y debe ser string");
    }

    return new EditarPilaDTO(
      proyectoId,
      cedulas.map((c) => String(c).trim()),
      columna,
      valor,
    );
  }
}

export interface EditarPilaResponse {
  modified: number;
  notFound: string[];
}
