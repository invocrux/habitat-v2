import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { ChatMessage } from './asistente.service';

export interface ConversacionResumen {
  id: string;
  titulo: string;
  mensajeCount: number;
  fechaCreacion: string;
  esActiva?: boolean;
}

export interface ConversacionDetalle {
  id: string;
  userId: string;
  titulo: string;
  mensajes: ChatMessage[];
  mensajeCount: number;
  fechaCreacion: string;
  esActiva?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ConversacionHistorialService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.CONNECTIOS[0].API;

  listar(userId: string): Observable<ConversacionResumen[]> {
    return this.http.get<ConversacionResumen[]>(
      `${this.apiUrl}/chat-historial`,
      { params: { userId } }
    );
  }

  obtener(id: string): Observable<ConversacionDetalle> {
    return this.http.get<ConversacionDetalle>(
      `${this.apiUrl}/chat-historial/${id}`
    );
  }

  archivar(userId: string, mensajes: ChatMessage[]): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(
      `${this.apiUrl}/chat-historial`,
      { userId, mensajes }
    );
  }

  eliminar(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/chat-historial/${id}`
    );
  }
}
