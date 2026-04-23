import { FaseBeneficiario } from "../../domain/entities/beneficiario.entity.js";
import { SeccionCampo } from "../../domain/entities/campo-personalizado.entity.js";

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
  dataType: "TEXTO" | "NUMERO" | "FECHA" | "BOOLEAN" | "LIST";
  esBasico: boolean;
  orden: number;
  esIdentificador: boolean;
  opciones: string[];
  // Campos de proceso
  definesProcess: boolean;
  processType: "INICIO" | "ETAPA" | "FIN" | null;
  stageNumber: number | null;
  faseConfigurada: boolean;
  seccion: SeccionCampo;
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
