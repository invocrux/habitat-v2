import { TablaConsolidada } from "../../entities/tabla-consolidada.entity.js";

export interface ITablaConsolidadaRepository {
  crearTabla(tabla: TablaConsolidada): Promise<TablaConsolidada>;
  listarTablasPorProyecto(proyectoId: string): Promise<TablaConsolidada[]>;
  eliminarTabla(id: string): Promise<void>;
}
