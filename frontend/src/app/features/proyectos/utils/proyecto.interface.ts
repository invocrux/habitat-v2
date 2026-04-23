export type EstadoProyecto = 'FORMULACION' | 'EJECUCION' | 'FACTURACION' | 'TERMINADO';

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
  LIST = 'LIST',
}

export enum SeccionCampo {
  SIN_CLASIFICAR = 'SIN_CLASIFICAR',
  VISIBLE_TODAS = 'VISIBLE_TODAS',
  IDENTIFICADOR = 'IDENTIFICADOR',
  VISIBLE_FASE = 'VISIBLE_FASE',
  INICIO = 'INICIO',
  ETAPA = 'ETAPA',
  FIN = 'FIN',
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
  proyectoId?: string | null; // Si viene, agrega beneficiarios a proyecto existente
  nombre: string;
  columnMappings: IColumnMappings[];
  data: Record<string, unknown>[];
  duplicateAction?: 'MOVER' | 'OMITIR';
  fase?: string;
}

export interface FormBeforeSaveProyect {
  proyectoId?: string | null; // Si viene, agrega beneficiarios a proyecto existente
  nombre: string | null;
  headers: ColumnConfig[];
  data: Record<string, unknown>[]
}

export interface IColumnMappings {
    excelColumn: string,
    fieldName: string,
    dataType: DataType,
    esIdentificador?: boolean,
    definesProcess: boolean,
    processType: Process | null,
    stageNumber: number | null,
    esBasico?: boolean,
    fase?: EstadoProyecto | null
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
  esIdentificador: boolean;
  definesProcess: boolean;
  processType: Process | null;
  stageNumber: number | null;
  enabled: boolean;
  esBasico: boolean;              // true = básico (visible en todas las fases), false = personalizado
  fase: EstadoProyecto | null;    // La fase específica cuando esBasico = false
  // En modo "agregar beneficiarios", indica que la columna ya existe en el proyecto
  // y por lo tanto no se puede editar ni desactivar desde el modal.
  locked?: boolean;
  lockReason?: string;
}

export interface ColumnaProyectoExistente {
  id: string;
  fieldName: string;
  dataType: string;
  fase: string | null;
  esBasico: boolean;
  esIdentificador: boolean;
  orden: number;
  opciones: string[];
  definesProcess: boolean;
  processType: 'INICIO' | 'ETAPA' | 'FIN' | null;
  stageNumber: number | null;
  faseConfigurada: boolean;
  seccion: SeccionCampo;
}

export interface ObtenerColumnasProyectoResponse {
  proyectoId: string;
  nombreProyecto: string;
  columns: ColumnaProyectoExistente[];
}

export interface ProcessTypeOption {
  value: string;
  label: string;
  disabled: boolean;
}

export interface ActualizarProyectoRequest {
  nombre?: string;
  estado?: EstadoProyecto;
}

export interface ActualizarProyectoResponse {
  id: string;
  nombre: string;
  estado: EstadoProyecto;
  totalBeneficiarios: number;
  creadoBy: string;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface DuplicarProyectoRequest {
  nuevoNombre?: string;
}

export interface DuplicarProyectoResponse {
  idProyecto: string;
}

export interface ValoresIdentificadorResponse {
  identifierFieldName: string | null;
  values: Array<{ value: string; fase: string }>;
}

export interface DuplicateItem {
  value: string;
  fase: string;
}

export interface DuplicateCheckResult {
  duplicates: DuplicateItem[];
  newRecords: string[];
  totalExcel: number;
}
