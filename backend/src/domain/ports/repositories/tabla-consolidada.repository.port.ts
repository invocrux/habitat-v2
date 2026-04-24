import { TablaConsolidada } from "../../entities/tabla-consolidada.entity.js";

export interface ITablaConsolidadaRepository {
  crearTabla(tabla: TablaConsolidada): Promise<TablaConsolidada>;
  listarTablasPorProyecto(proyectoId: string): Promise<TablaConsolidada[]>;
  obtenerPorIdYProyecto(tablaId: string, proyectoId: string): Promise<TablaConsolidada | null>;
  actualizarTabla(tabla: TablaConsolidada): Promise<TablaConsolidada>;
  eliminarTabla(id: string): Promise<void>;
}
