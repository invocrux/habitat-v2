import { EstadoProyecto } from "../../domain/entities/proyecto.entity.js";

export class ActualizarProyectoDTO {
  constructor(
    public readonly id: string,
    public readonly nombre?: string,
    public readonly estado?: EstadoProyecto,
  ) {}

  static validar(body: any): ActualizarProyectoDTO {
    const { id, nombre, estado } = body;

    if (!id || typeof id !== "string") {
      throw new Error("El id del proyecto es requerido");
    }

    if (nombre !== undefined && typeof nombre !== "string") {
      throw new Error("El nombre debe ser un string");
    }

    if (nombre !== undefined && nombre.trim().length === 0) {
      throw new Error("El nombre no puede estar vacío");
    }

    if (estado !== undefined) {
      const estadosValidos = Object.values(EstadoProyecto);
      if (!estadosValidos.includes(estado)) {
        throw new Error(`Estado inválido. Estados válidos: ${estadosValidos.join(", ")}`);
      }
    }

    if (nombre === undefined && estado === undefined) {
      throw new Error("Debe proporcionar al menos un campo para actualizar (nombre o estado)");
    }

    return new ActualizarProyectoDTO(id, nombre?.trim(), estado);
  }
}
