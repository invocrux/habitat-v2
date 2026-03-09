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
}
