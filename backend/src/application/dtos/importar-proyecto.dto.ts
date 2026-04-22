import { DuplicateAction, IColumnMappings } from "../inputs/importar-proyecto.inputs.js";

export class ImportarProyectoDTO {
  proyectoId?: string; // Si viene, agrega beneficiarios a proyecto existente
  nombre: string;
  columnMappings: IColumnMappings[];
  data: Record<string, unknown>[];
  duplicateAction?: DuplicateAction; // MOVER | OMITIR (solo relevante en modo agregar)
  fase?: string; // Fase destino de los beneficiarios (en modo agregar)
  
  constructor(
    nombre: string,
    columnMappings: IColumnMappings[],
    data: Record<string, unknown>[],
    proyectoId?: string,
    duplicateAction?: DuplicateAction,
    fase?: string,
  ) {
    this.proyectoId = proyectoId;
    this.nombre = nombre;
    this.columnMappings = columnMappings;
    this.data = data;
    this.duplicateAction = duplicateAction;
    this.fase = fase;
  }
}
