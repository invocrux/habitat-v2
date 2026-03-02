export interface BeneficiariosRequest {
  proyectoId: string;
  fase: string;
  filtros?: {
    cedula?: string[];
    nombre?: string[];
  };
  page: number;
  limit: number;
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
}

export enum DataType {
    Fecha = "FECHA",
    Numero = "NUMERO",
    Texto = "TEXTO",
}

export interface Row {
    id:      string;
    valores: Record<string, string | null>;
}

