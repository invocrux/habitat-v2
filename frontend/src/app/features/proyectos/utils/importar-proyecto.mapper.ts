import {
  ColumnConfig,
  FormBeforeSaveProyect,
  IColumnMappings,
  ImportarExcel,
} from './proyecto.interface';

export class ImportarProyectoMapper {
  static handle(input: FormBeforeSaveProyect): ImportarExcel {
    const { proyectoId, nombre, headers, data } = input;
    return {
      proyectoId: proyectoId ?? null,
      nombre: nombre || 'sin nombre',
      columnMappings: headers.map(b => this.mappingColumns(b)),
      data: [...data],
    };
  }

  private static mappingColumns(data: ColumnConfig): IColumnMappings {
    return {
      excelColumn: data.excelColumn,
      fieldName: data.fieldName,
      dataType: data.dataType || 'TEXTO',
      esIdentificador: data.esIdentificador ?? false,
      definesProcess: data.definesProcess,
      processType: data.processType,
      stageNumber: data.stageNumber,
      esBasico: data.esBasico ?? true,
      fase: data.fase ?? null,
    };
  }
}
