import { Proyecto } from "../../entities/proyecto.entity.js";

export interface IProyectoRepository {
  crearProyecto(proyecto: Proyecto): Promise<Proyecto>;
  obtenerPorId(id: string): Promise<Proyecto | null>;
  obtenerTodos(): Promise<Proyecto[]>;
  eliminarProyecto(id: string): Promise<void>;
}
