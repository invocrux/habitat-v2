import { FaseBeneficiario } from "../../domain/entities/beneficiario.entity.js";

export interface IObtenerBeneficiariosInput {
  proyectoId: string;
  fase: FaseBeneficiario;
  filtros?: Record<string, string[]>;
  page?: number;
  limit?: number;
}

export interface IHeaderColumn {
  id: string;
  fieldName: string;
  dataType: "TEXTO" | "NUMERO" | "FECHA" | "BOOLEAN";
  esBasico: boolean;
  orden: number;
}

export interface IBeneficiarioRow {
  id: string;
  valores: Record<string, string | null>;
}

export interface IObtenerBeneficiariosResponse {
  nombreProyecto: string;
  headers: IHeaderColumn[];
  rows: IBeneficiarioRow[];
  total: number;
  page: number;
  limit: number;
}
