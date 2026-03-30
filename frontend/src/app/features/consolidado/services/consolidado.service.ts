import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';

const API = environment.CONNECTIOS[0].API;

export interface ColumnaConsolidada {
  id: string;
  label: string;
  fase: string;
}

export interface TablaConsolidada {
  id: string;
  nombre: string;
  columnas: ColumnaConsolidada[];
  autoCharts: boolean;
  fechaCreacion: string;
}

export interface CrearTablaRequest {
  nombre: string;
  columnas: ColumnaConsolidada[];
  autoCharts: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ConsolidadoService {
  private readonly http = inject(HttpClient);

  crearTabla(proyectoId: string, body: CrearTablaRequest): Observable<TablaConsolidada> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas`;
    return this.http.post<TablaConsolidada>(url, body);
  }

  listarTablas(proyectoId: string): Observable<{ tablas: TablaConsolidada[] }> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas`;
    return this.http.get<{ tablas: TablaConsolidada[] }>(url);
  }

  eliminarTabla(proyectoId: string, tablaId: string): Observable<void> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas/${tablaId}`;
    return this.http.delete<void>(url);
  }

  obtenerDatos(proyectoId: string, tablaId: string): Observable<{
    headers: { key: string; label: string }[];
    rows: Record<string, any>[];
    total: number;
  }> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas/${tablaId}/datos`;
    return this.http.get(url) as Observable<any>;
  }
}
