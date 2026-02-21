import { inject, Injectable, NgZone, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment.local';
import { AuthService } from './auth.service';
import { ErrorHandlerService } from '../../../shared/services';

// Tipos para Google Identity Services (OAuth2)
declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initCodeClient: (config: GoogleOAuth2Config) => GoogleCodeClient;
        };
      };
    };
  }
}

interface GoogleOAuth2Config {
  client_id: string;
  scope: string;
  callback: (response: GoogleCodeResponse) => void;
  ux_mode?: 'popup' | 'redirect';
}

interface GoogleCodeClient {
  requestCode: () => void;
}

interface GoogleCodeResponse {
  code: string;
  scope: string;
}

export interface GoogleAuthResponse {
  token: string;
  usuario: {
    id: number;
    email: string;
    nombre: string;
    apellido: string;
  };
}

@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  private http = inject(HttpClient);
  private ngZone = inject(NgZone);
  private router = inject(Router);
  private authService = inject(AuthService);
  private errorHandler = inject(ErrorHandlerService);

  private readonly clientId = environment.CONNECTIOS[0].GOOGLE_CLIENT_ID;
  private readonly apiUrl = environment.CONNECTIOS[0].API;
  private readonly scriptId = 'google-gsi-script';

  private codeClient: GoogleCodeClient | null = null;

  readonly sdkReady = signal(false);
  readonly isLoading = signal(false);

  /**
   * Carga el script de Google Identity Services y lo inicializa
   */
  initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.sdkReady()) {
        resolve();
        return;
      }

      if (document.getElementById(this.scriptId)) {
        this.initializeGoogleClient();
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.id = this.scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;

      script.onload = () => {
        this.initializeGoogleClient();
        resolve();
      };

      script.onerror = () => {
        reject(new Error('No se pudo cargar el SDK de Google'));
      };

      document.head.appendChild(script);
    });
  }

  /**
   * Inicializa el cliente OAuth2 de Google
   */
  private initializeGoogleClient(): void {
    if (!window.google) {
      console.error('Google SDK no disponible');
      return;
    }

    this.codeClient = window.google.accounts.oauth2.initCodeClient({
      client_id: this.clientId,
      scope: 'email profile',
      ux_mode: 'popup',
      callback: (response) => this.handleCodeResponse(response),
    });

    this.sdkReady.set(true);
  }

  /**
   * Callback cuando Google devuelve el authorization code
   */
  private handleCodeResponse(response: GoogleCodeResponse): void {
    this.ngZone.run(() => {
      if (response.code) {
        this.isLoading.set(true);

        this.http.post<GoogleAuthResponse>(`${this.apiUrl}/auth/google`, {
          code: response.code,
        }).pipe(
          catchError(this.errorHandler.handle)
        ).subscribe({
          next: (value) => {
            this.authService.handleExternalLogin({
              token: value.token,
              usuario: {
                id: value.usuario.id.toString(),
                email: value.usuario.email,
                nombre: value.usuario.nombre,
                apellido: value.usuario.apellido,
                rolId: '',
              },
            });
            this.router.navigate(['/home']);
          },
          complete: () => this.isLoading.set(false),
        });
      }
    });
  }

  /**
   * Abre el popup de Google para iniciar sesión
   */
  signIn(): void {
    if (!this.sdkReady() || !this.codeClient) {
      console.error('Google SDK no está inicializado');
      return;
    }

    this.codeClient.requestCode();
  }
}
