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

export interface ConfigTablaAgregacion {
  campoAgrupadorId: string;
  campoAgrupadorLabel: string;
  campoAgrupadorOpciones: string[];
}

export interface FiltroResponsableConfig {
  columnaId: string;
  columnaLabel: string;
  valor: string;
}

export interface CondicionFilaFiltro {
  columnaId: string;
  columnaLabel: string;
  valores: string[];
}

export interface FilaTablaFiltro {
  nombre: string;
  condiciones: CondicionFilaFiltro[];
}

export interface ConfigTablaFiltros {
  modoConstruccion: 'RESPONSABLE' | 'PROYECTO';
  filtroResponsable?: FiltroResponsableConfig;
  filas: FilaTablaFiltro[];
}

export type ConfigTablaConsolidada = ConfigTablaAgregacion | ConfigTablaFiltros;

/** Tablas creadas con el asistente de filtros por filas (AGREGACION + config con filas). */
export function esTablaConsolidadaEditableEnModal(tabla: TablaConsolidada): boolean {
  if (tabla.tipo !== 'AGREGACION') return false;
  const c = tabla.config;
  return !!c && typeof c === 'object' && 'filas' in c && Array.isArray((c as ConfigTablaFiltros).filas);
}

export interface TablaConsolidada {
  id: string;
  nombre: string;
  tipo: 'DATOS' | 'AGREGACION';
  columnas: ColumnaConsolidada[];
  config: ConfigTablaConsolidada | null;
  autoCharts: boolean;
  fechaCreacion: string;
}

export interface CrearTablaRequest {
  nombre: string;
  tipo: 'DATOS' | 'AGREGACION';
  columnas: ColumnaConsolidada[];
  config?: ConfigTablaConsolidada;
  autoCharts: boolean;
}

export interface CalcularCantidadRequest {
  condiciones: {
    columnaId: string;
    valores: string[];
  }[];
  filtroResponsable?: {
    columnaId: string;
    valor: string;
  };
}

export interface DatosTablaResponse {
  tipo: 'DATOS' | 'AGREGACION';
  headers: { key: string; label: string }[];
  rows: Record<string, any>[];
  total: number;
}

export interface ValoresUnicosCampoResponse {
  valores: string[];
  tieneVacios: boolean;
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

  actualizarTabla(proyectoId: string, tablaId: string, body: CrearTablaRequest): Observable<TablaConsolidada> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas/${tablaId}`;
    return this.http.put<TablaConsolidada>(url, body);
  }

  obtenerDatos(proyectoId: string, tablaId: string): Observable<DatosTablaResponse> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas/${tablaId}/datos`;
    return this.http.get<DatosTablaResponse>(url);
  }

  obtenerValoresUnicosCampo(proyectoId: string, columnaId: string): Observable<ValoresUnicosCampoResponse> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas/columnas/${columnaId}/valores-unicos`;
    return this.http.get<ValoresUnicosCampoResponse>(url);
  }

  calcularCantidad(proyectoId: string, body: CalcularCantidadRequest): Observable<{ cantidad: number }> {
    const url = `${API}/proyectos/${proyectoId}/tablas-consolidadas/calcular-cantidad`;
    return this.http.post<{ cantidad: number }>(url, body);
  }
}
