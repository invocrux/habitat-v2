export class ObtenerColumnasProyectoDTO {
  proyectoId: string;

  constructor(proyectoId: string) {
    this.proyectoId = proyectoId;
  }

  static validar(params: unknown): ObtenerColumnasProyectoDTO {
    if (!params || typeof params !== "object") {
      throw new Error("Los parametros son requeridos");
    }

    const { id } = params as Record<string, unknown>;

    if (!id || typeof id !== "string") {
      throw new Error("El id del proyecto es requerido y debe ser string");
    }

    return new ObtenerColumnasProyectoDTO(id);
  }
}
