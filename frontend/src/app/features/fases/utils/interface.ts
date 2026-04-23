export interface BeneficiariosRequest {
  proyectoId: string;
  fase: string;
  /** filtros por fieldName → valores seleccionados */
  filtros?: Record<string, string[]>;
  page: number;
  limit: number;
  search?: string;
}


export interface BeneficiariosResponse {
    nombreProyecto: string;
    headers:        Header[];
    rows:           Row[];
    total:          number;
    page:           number;
    limit:          number;
}

export interface Header {
    id:        string;
    fieldName: string;
    dataType:  DataType;
    esBasico:  boolean;
    orden:     number;
    esIdentificador: boolean;
    opciones: string[];
    // Campos de proceso
    definesProcess: boolean;
    processType: 'INICIO' | 'ETAPA' | 'FIN' | null;
    stageNumber: number | null;
    faseConfigurada: boolean;
    seccion: string;
}

export enum DataType {
    Fecha = "FECHA",
    Numero = "NUMERO",
    Texto = "TEXTO",
    Boolean = "BOOLEAN",
    List = "LIST",
}

export interface Row {
    id:      string;
    valores: Record<string, string | null>;
}

