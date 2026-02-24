export type EstadoProyecto = 'EJECUCION' | 'PLANIFICACION' | 'FINALIZADO';

export enum Process {
  INICIO = 'INICIO',
  ETAPA = 'ETAPA',
  FIN = 'FIN',
}

export enum DataType {
  TEXTO = 'TEXTO',
  NUMERO = 'NUMERO',
  FECHA = 'FECHA',
  BOOLEAN = 'BOOLEAN',
}

export interface Responsable {
  nombre: string;
  avatar?: string;
  iniciales?: string;
}

export interface Proyecto {
  id: string;
  nombre: string;
  beneficiario: string;
  estado: EstadoProyecto;
  progreso: number;
  ultimaActualizacion: string;
  responsable: Responsable;
}

export interface ListarProyectos {
  creadoPor: string;
  estado: string;
  fechaActualizacion: string;
  fechaCreacion: string;
  fotoCreadoPor: string;
  id: string;
  nombre: string;
  totalBeneficiarios: number;
}

export interface ImportarExcel {
  nombre: string;
  columnMappings: IColumnMappings[];
  data: Record<string, unknown>[];
}

export interface FormBeforeSaveProyect {
  nombre: string | null;
  headers: ColumnConfig[];
  data: Record<string, unknown>[]
}

export interface IColumnMappings {
    excelColumn: string,
    fieldName: string,
    dataType: DataType,
    definesProcess: boolean,
    processType: Process | null,
    stageNumber: number | null,
    esBasico?: boolean
}

export interface Step {
  number: number;
  label: string;
}

export type ProcessType = Process | null;

export interface ColumnConfig {
  excelColumn: string;
  fieldName: string;
  dataType: DataType;
  definesProcess: boolean;
  processType: Process | null;
  stageNumber: number | null;
  enabled: boolean;
}

export interface ProcessTypeOption {
  value: string;
  label: string;
  disabled: boolean;
}
