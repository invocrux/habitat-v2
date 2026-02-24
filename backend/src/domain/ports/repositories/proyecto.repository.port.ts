import { Proyecto, EstadoProyecto } from "../../entities/proyecto.entity.js";

export interface ProyectoConUsuario {
  id: string;
  nombre: string;
  estado: EstadoProyecto;
  totalBeneficiarios: number;
  creadoPor: string;
  fotoCreadoPor: string | null;
  fechaCreacion: Date;
  fechaActualizacion: Date;
}

export interface IProyectoRepository {
  crearProyecto(proyecto: Proyecto): Promise<Proyecto>;
  obtenerPorId(id: string): Promise<Proyecto | null>;
  obtenerTodos(): Promise<Proyecto[]>;
  listarConUsuario(): Promise<ProyectoConUsuario[]>;
  eliminarProyecto(id: string): Promise<void>;
}
