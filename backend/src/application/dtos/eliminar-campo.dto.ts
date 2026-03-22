export class EliminarCampoDTO {
  proyectoId: string;
  campoId: string;

  constructor(proyectoId: string, campoId: string) {
    this.proyectoId = proyectoId;
    this.campoId = campoId;
  }

  static validar(body: unknown): EliminarCampoDTO {
    if (!body || typeof body !== "object") {
      throw new Error("El body es requerido");
    }

    const { proyectoId, campoId } = body as Record<string, unknown>;

    if (!proyectoId || typeof proyectoId !== "string") {
      throw new Error("proyectoId es requerido y debe ser string");
    }

    if (!campoId || typeof campoId !== "string") {
      throw new Error("campoId es requerido y debe ser string");
    }

    return new EliminarCampoDTO(proyectoId, campoId);
  }
}
