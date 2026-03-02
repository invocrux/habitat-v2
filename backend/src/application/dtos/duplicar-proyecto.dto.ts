export class DuplicarProyectoDTO {
  constructor(
    public readonly proyectoId: string,
    public readonly nuevoNombre?: string,
  ) {}

  static validar(body: any): DuplicarProyectoDTO {
    const { proyectoId, nuevoNombre } = body;

    if (!proyectoId || typeof proyectoId !== "string") {
      throw new Error("El id del proyecto a duplicar es requerido");
    }

    if (nuevoNombre !== undefined && typeof nuevoNombre !== "string") {
      throw new Error("El nuevo nombre debe ser un string");
    }

    if (nuevoNombre !== undefined && nuevoNombre.trim().length === 0) {
      throw new Error("El nuevo nombre no puede estar vacío");
    }

    return new DuplicarProyectoDTO(proyectoId, nuevoNombre?.trim());
  }
}
