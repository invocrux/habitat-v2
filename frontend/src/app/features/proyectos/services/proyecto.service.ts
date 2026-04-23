import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ImportarExcel,
  ListarProyectos,
  ActualizarProyectoRequest,
  ActualizarProyectoResponse,
  DuplicarProyectoRequest,
  DuplicarProyectoResponse,
  ValoresIdentificadorResponse,
  ObtenerColumnasProyectoResponse,
  SeccionCampo,
} from '../utils';
import { environment } from '../../../../environments/environment';

const API = environment.CONNECTIOS[0].API;

export interface ConfigurarCampoPayload {
  id: string;
  esBasico: boolean;
  esIdentificador: boolean;
  definesProcess: boolean;
  processType: 'INICIO' | 'ETAPA' | 'FIN' | null;
  stageNumber: number | null;
  fase: string | null;
  orden: number;
  seccion: SeccionCampo;
}

@Injectable({
  providedIn: 'root',
})
export class ProyectoService {
  private readonly http = inject(HttpClient);

  listarProyectos(): Observable<ListarProyectos[]> {
    const url = `${API}/proyectos`;
    return this.http.get<ListarProyectos[]>(url);
  }

  importarExcel(body: ImportarExcel): Observable<{ idProyecto: string }> {
    const url = `${API}/proyectos/importar`;
    return this.http.post<{ idProyecto: string }>(url, body);
  }

  eliminarProyecto(id: string): Observable<{ message: string }> {
    const url = `${API}/proyectos/${id}`;
    return this.http.delete<{ message: string }>(url);
  }

  actualizarProyecto(id: string, body: ActualizarProyectoRequest): Observable<ActualizarProyectoResponse> {
    const url = `${API}/proyectos/${id}`;
    return this.http.patch<ActualizarProyectoResponse>(url, body);
  }

  duplicarProyecto(id: string, body?: DuplicarProyectoRequest): Observable<DuplicarProyectoResponse> {
    const url = `${API}/proyectos/${id}/duplicar`;
    return this.http.post<DuplicarProyectoResponse>(url, body ?? {});
  }

  obtenerValoresIdentificador(proyectoId: string): Observable<ValoresIdentificadorResponse> {
    const url = `${API}/proyectos/${proyectoId}/valores-identificador`;
    return this.http.get<ValoresIdentificadorResponse>(url);
  }

  obtenerColumnasProyecto(proyectoId: string): Observable<ObtenerColumnasProyectoResponse> {
    const url = `${API}/proyectos/${proyectoId}/columnas`;
    return this.http.get<ObtenerColumnasProyectoResponse>(url);
  }

  configurarCamposFase(proyectoId: string, faseActual: string, campos: ConfigurarCampoPayload[]): Observable<{ message: string }> {
    const url = `${API}/proyectos/${proyectoId}/campos/configurar-fase`;
    return this.http.patch<{ message: string }>(url, { faseActual, campos });
  }
}

