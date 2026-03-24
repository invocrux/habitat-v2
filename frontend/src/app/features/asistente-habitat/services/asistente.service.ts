import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

export interface ChatContext {
  proyectoId?: string;
  proyectoNombre?: string;
  fase?: string;
}

export interface ChatRequest {
  userId: string;
  mensaje: string;
  contexto?: ChatContext;
}

export interface ChatResponseData {
  respuesta: string;
  toolsEjecutadas: (string | undefined)[];
  duracionMs: number;
  timestamp: string;
}

export interface ChatResponse {
  success: boolean;
  data?: ChatResponseData;
  error?: {
    code: string;
    message: string;
    details?: object;
  };
  timeStamp: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SessionResponse {
  success: boolean;
  data: {
    chatHistory: ChatMessage[];
  };
  timeStamp: string;
}

export interface UploadResponse {
  success: boolean;
  data?: {
    nombreArchivo: string;
    totalFilas: number;
    columnas: string[];
    muestra: Record<string, string>[];
  };
  error?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AsistenteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.CONNECTIOS[0].AI_API;

  sendMessage(
    userId: string,
    mensaje: string,
    contexto?: ChatContext
  ): Observable<ChatResponse> {
    const body: ChatRequest = { userId, mensaje };

    if (contexto) {
      body.contexto = contexto;
    }

    return this.http.post<ChatResponse>(`${this.apiUrl}/chat`, body);
  }

  clearSession(userId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.apiUrl}/chat/session`, {
      body: { userId },
    });
  }

  getSession(userId: string): Observable<SessionResponse> {
    return this.http.get<SessionResponse>(`${this.apiUrl}/chat/session`, {
      params: { userId },
    });
  }

  uploadFile(userId: string, file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append('archivo', file);
    formData.append('userId', userId);
    return this.http.post<UploadResponse>(`${this.apiUrl}/chat/upload`, formData);
  }
}
