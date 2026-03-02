import { IColumnMappings } from "../inputs/importar-proyecto.inputs.js";

export class ImportarProyectoDTO {
  proyectoId?: string; // Si viene, agrega beneficiarios a proyecto existente
  nombre: string;
  columnMappings: IColumnMappings[];
  data: Record<string, unknown>[];
  
  constructor(
    nombre: string,
    columnMappings: IColumnMappings[],
    data: Record<string, unknown>[],
    proyectoId?: string,
  ) {
    this.proyectoId = proyectoId;
    this.nombre = nombre;
    this.columnMappings = columnMappings;
    this.data = data;
  }
}
