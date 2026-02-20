import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, Observable } from 'rxjs';
import { ToastService } from './toast.service';

interface ApiError {
  message?: string;
  error?: string;
  statusCode?: number;
}

@Injectable({ providedIn: 'root' })
export class ErrorHandlerService {
  private toast = inject(ToastService);

  /**
   * Maneja errores de peticiones HTTP y otros errores.
   * Uso: catchError(this.errorHandler.handle)
   */
  public readonly handle = (error: HttpErrorResponse | Error): Observable<never> => {
    const { title, message } = this.parseError(error);
    this.toast.error({ title, message });
    return EMPTY;
  };

  private parseError(error: HttpErrorResponse | Error): { title: string; message: string } {
    // Error HTTP
    if (error instanceof HttpErrorResponse) {
      return this.parseHttpError(error);
    }

    // Error genérico de JavaScript
    return {
      title: 'Error',
      message: error.message || 'Ocurrió un error inesperado',
    };
  }

  private parseHttpError(error: HttpErrorResponse): { title: string; message: string } {
    const apiError = error.error as ApiError;

    // Mensaje del backend (soporta tanto 'message' como 'error')
    const backendMessage = apiError?.message || apiError?.error;
    if (backendMessage) {
      return {
        title: this.getTitleByStatus(error.status),
        message: backendMessage,
      };
    }

    // Error por status code (fallback si el backend no envía mensaje)
    switch (error.status) {
      case 0:
        return {
          title: 'Sin conexión',
          message: 'No se pudo conectar con el servidor. Verificá tu conexión a internet.',
        };
      case 400:
        return {
          title: 'Solicitud inválida',
          message: apiError?.error || 'Los datos enviados no son válidos.',
        };
      case 401:
        return {
          title: 'No autorizado',
          message: 'Tu sesión expiró. Por favor, iniciá sesión nuevamente.',
        };
      case 403:
        return {
          title: 'Acceso denegado',
          message: 'No tenés permisos para realizar esta acción.',
        };
      case 404:
        return {
          title: 'No encontrado',
          message: 'El recurso solicitado no existe.',
        };
      case 409:
        return {
          title: 'Conflicto',
          message: apiError?.error || 'El recurso ya existe o hay un conflicto con los datos.',
        };
      case 422:
        return {
          title: 'Error de validación',
          message: apiError?.error || 'Los datos enviados no pasaron la validación.',
        };
      case 500:
        return {
          title: 'Error del servidor',
          message: 'Ocurrió un error interno. Intentá nuevamente más tarde.',
        };
      case 502:
      case 503:
      case 504:
        return {
          title: 'Servicio no disponible',
          message: 'El servidor no está disponible en este momento. Intentá más tarde.',
        };
      default:
        return {
          title: 'Error',
          message: `Ocurrió un error inesperado (código ${error.status}).`,
        };
    }
  }

  private getTitleByStatus(status: number): string {
    console.log('handle error', status);
    if (status >= 500) return 'Error del servidor';
    if (status >= 400) return 'Error';
    return 'Error';
  }
}
