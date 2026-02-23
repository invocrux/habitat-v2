import { IColumnMappings } from "../inputs/importar-proyecto.inputs.js";

export class ImportarProyectoDTO {
  nombre: string;
  columnMappings: IColumnMappings[];
  data: Record<string, unknown>[];
  constructor(
    nombre: string,
    columnMappings: IColumnMappings[],
    data: Record<string, unknown>[],
  ) {
    this.nombre = nombre;
    this.columnMappings = columnMappings;
    this.data = data;
  }
}
