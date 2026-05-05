import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { BeneficiariosRequest, BeneficiariosResponse } from '../utils/interface';

const API = environment.CONNECTIOS[0].API;

export interface EditarPilaRequest {
  proyectoId: string;
  cedulas: string[];
  columna: string;
  valor: string;
}

export interface EditarPilaResponse {
  modified: number;
  notFound: string[];
}

export interface AgregarCampoRequest {
  fase: string;
  fieldName: string;
  dataType: string;
  defaultValue: string | null;
  listOptions: string[] | null;
  definesProcess: boolean;
  processType: string | null;
  stageNumber: number | null;
  displacedField: { fieldName: string; newStageNumber: number } | null;
}

export interface AgregarCampoResponse {
  id: string;
  fieldName: string;
}

export interface ActualizarCampoRequest {
  fieldName: string;
  listOptions: string[] | null;
  definesProcess: boolean;
  processType: string | null;
  stageNumber: number | null;
  displacedField: { fieldName: string; newStageNumber: number } | null;
}

export interface ActualizarCampoResponse {
  id: string;
  fieldName: string;
}

export interface HistorialItemResponse {
  id: string;
  beneficiarioId: string;
  tipoEvento: 'CREACION' | 'EDICION' | 'CAMBIO_FASE' | 'ELIMINACION';
  descripcion: string;
  datosAnteriores: Record<string, unknown> | null;
  datosNuevos: Record<string, unknown> | null;
  usuarioId: string;
  usuarioNombre?: string;
  usuarioRol?: string;
  fechaEvento: string;
  metadata?: Record<string, unknown> | null;
}

export interface ColumnaProyectoResponse {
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
}

export interface ObtenerColumnasProyectoResponse {
  proyectoId: string;
  nombreProyecto: string;
  columns: ColumnaProyectoResponse[];
}

export interface CambiarFaseRequest {
  proyectoId: string;
  cedulas: string[];
  faseDestino: string;
}

export interface CambiarFaseResponse {
  moved: number;
  notFound: string[];
  faseOrigen: string;
  faseDestino: string;
}

export interface CambioCelda {
  beneficiarioId: string;
  cambios: Record<string, string>;
}

export interface ActualizarCeldasRequest {
  proyectoId: string;
  celdas: CambioCelda[];
}

export interface ActualizarCeldasResponse {
  updated: number;
  errors: string[];
}

export interface ToggleEsBasicoResponse {
  id: string;
  fieldName: string;
  esBasico: boolean;
}

export interface ValoresUnicosCampoResponse {
  valores: string[];
  tieneVacios: boolean;
  conteos: { valor: string; count: number; rawVariants: string[] }[];
  countVacios: number;
}

export interface PreviewTipoCampoRequest {
  nextDataType: string;
  listOptions?: string[] | null;
}

export interface PreviewTipoCampoResponse {
  currentDataType: string;
  nextDataType: string;
  totalWithValue: number;
  compatibleCount: number;
  incompatibleCount: number;
  incompatibleSamples: string[];
  willClearIncompatibleValues: boolean;
}

export interface ConfigurarCampoRequest {
  fieldName: string;
  dataType: string;
  listOptions?: string[] | null;
  clearIncompatibleValues: boolean;
}

export interface ConfigurarCampoResponse {
  id: string;
  fieldName: string;
  dataType: string;
  clearedCount: number;
}

@Injectable({
  providedIn: 'root',
})
export class FasesService {
  private readonly http = inject(HttpClient);

  obtenerBeneficiarios(body: BeneficiariosRequest): Observable<BeneficiariosResponse> {
    const url = `${API}/proyectos/beneficiarios`;
    return this.http.post<BeneficiariosResponse>(url, body);
  }

  editarPila(body: EditarPilaRequest): Observable<EditarPilaResponse> {
    const url = `${API}/proyectos/beneficiarios/bulk-edit`;
    return this.http.put<EditarPilaResponse>(url, body);
  }

  agregarCampo(proyectoId: string, body: AgregarCampoRequest): Observable<AgregarCampoResponse> {
    const url = `${API}/proyectos/${proyectoId}/campos`;
    return this.http.post<AgregarCampoResponse>(url, body);
  }

  actualizarCampo(proyectoId: string, campoId: string, body: ActualizarCampoRequest): Observable<ActualizarCampoResponse> {
    const url = `${API}/proyectos/${proyectoId}/campos/${campoId}`;
    return this.http.patch<ActualizarCampoResponse>(url, body);
  }

  eliminarCampo(proyectoId: string, campoId: string): Observable<{ message: string }> {
    const url = `${API}/proyectos/${proyectoId}/campos/${campoId}`;
    return this.http.delete<{ message: string }>(url);
  }

  getHistorial(beneficiarioId: string): Observable<HistorialItemResponse[]> {
    const url = `${API}/proyectos/beneficiarios/${beneficiarioId}/historial`;
    return this.http.get<HistorialItemResponse[]>(url);
  }

  cambiarFase(body: CambiarFaseRequest): Observable<CambiarFaseResponse> {
    const url = `${API}/proyectos/beneficiarios/cambiar-fase`;
    return this.http.post<CambiarFaseResponse>(url, body);
  }

  actualizarCeldas(body: ActualizarCeldasRequest): Observable<ActualizarCeldasResponse> {
    const url = `${API}/proyectos/beneficiarios/celdas`;
    return this.http.patch<ActualizarCeldasResponse>(url, body);
  }

  reordenarCampos(proyectoId: string, campos: { campoId: string; nuevoOrden: number }[]): Observable<{ message: string }> {
    const url = `${API}/proyectos/${proyectoId}/campos/reordenar`;
    return this.http.patch<{ message: string }>(url, { campos });
  }

  obtenerColumnasProyecto(proyectoId: string): Observable<ObtenerColumnasProyectoResponse> {
    const url = `${API}/proyectos/${proyectoId}/columnas`;
    return this.http.get<ObtenerColumnasProyectoResponse>(url);
  }

  toggleEsBasico(proyectoId: string, campoId: string, esBasico: boolean, faseActual: string | null): Observable<ToggleEsBasicoResponse> {
    const url = `${API}/proyectos/${proyectoId}/campos/${campoId}/es-basico`;
    return this.http.patch<ToggleEsBasicoResponse>(url, { esBasico, faseActual });
  }

  eliminarBeneficiario(proyectoId: string, beneficiarioId: string): Observable<{ message: string }> {
    const url = `${API}/proyectos/${proyectoId}/beneficiarios/${beneficiarioId}`;
    return this.http.delete<{ message: string }>(url);
  }

  /**
   * Fetches unique values for a given field (by campo ID) across the entire
   * project. Used by the Fases filter modal in server-filter mode.
   * If `fase` is provided, only beneficiaries in that phase are considered.
   * Endpoint: GET /api/proyectos/:proyectoId/tablas-consolidadas/columnas/:columnaId/valores-unicos
   */
  obtenerValoresUnicosCampo(proyectoId: string, columnaId: string, fase?: string): Observable<ValoresUnicosCampoResponse> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas/columnas/${columnaId}/valores-unicos`;
    if (fase) {
      return this.http.get<ValoresUnicosCampoResponse>(url, { params: { fase } });
    }
    return this.http.get<ValoresUnicosCampoResponse>(url);
  }

  previewTipoCampo(proyectoId: string, campoId: string, body: PreviewTipoCampoRequest): Observable<PreviewTipoCampoResponse> {
    const url = `${API}/proyectos/${proyectoId}/campos/${campoId}/preview-tipo`;
    return this.http.post<PreviewTipoCampoResponse>(url, body);
  }

  configurarCampo(proyectoId: string, campoId: string, body: ConfigurarCampoRequest): Observable<ConfigurarCampoResponse> {
    const url = `${API}/proyectos/${proyectoId}/campos/${campoId}/configurar`;
    return this.http.put<ConfigurarCampoResponse>(url, body);
  }
}
