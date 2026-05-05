import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

const API = environment.CONNECTIOS[0].API;

export interface AuditSubjectItem {
  auditSubjectId: string;
  beneficiarioId: string | null;
  displayName: string | null;
  identifier: string | null;
  initials: string | null;
  isDeleted: boolean;
  hasHistory: boolean;
  lastEventAt: string | null;
}

export interface ListarSubjectsResponse {
  items: AuditSubjectItem[];
  nextCursor: string | null;
}

export interface AuditCambio {
  fieldKey: string;
  fieldLabel: string;
  before: string | null;
  after: string | null;
  displayType?: string;
}

export interface AuditEventoItem {
  id: string;
  eventType: 'CREACION' | 'EDICION_CAMPO' | 'CAMBIO_FASE' | 'ELIMINACION' | 'IMPORTACION';
  source: string | null;
  summary: string;
  changes: AuditCambio[] | null;
  context: Record<string, unknown> | null;
  actorUserId: string | null;
  actorNombre: string | null;
  actorRol: string | null;
  groupId: string | null;
  createdAt: string;
}

export interface AuditSubjectMeta {
  auditSubjectId: string;
  beneficiarioId: string | null;
  displayName: string | null;
  identifier: string | null;
  initials: string | null;
  isDeleted: boolean;
}

export interface TimelineResponse {
  subject: AuditSubjectMeta;
  eventos: AuditEventoItem[];
  nextCursor: string | null;
}

@Injectable({ providedIn: 'root' })
export class HistorialService {
  private readonly http = inject(HttpClient);

  listarSubjects(
    proyectoId: string,
    search?: string,
    cursor?: string,
    limit = 50
  ): Observable<ListarSubjectsResponse> {
    let url = `${API}/proyectos/${proyectoId}/historial/beneficiarios?limit=${limit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (cursor) url += `&cursor=${encodeURIComponent(cursor)}`;
    return this.http.get<ListarSubjectsResponse>(url);
  }

  obtenerTimeline(
    proyectoId: string,
    auditSubjectId: string,
    cursor?: string,
    limit = 20
  ): Observable<TimelineResponse> {
    let url = `${API}/proyectos/${proyectoId}/historial/beneficiarios/${auditSubjectId}/eventos?limit=${limit}`;
    if (cursor) url += `&cursor=${encodeURIComponent(cursor)}`;
    return this.http.get<TimelineResponse>(url);
  }
}
