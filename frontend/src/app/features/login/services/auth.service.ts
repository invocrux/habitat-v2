import { HttpClient } from '@angular/common/http';
import {
  computed,
  DestroyRef,
  inject,
  Injectable,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { catchError, Observable, tap } from 'rxjs';
import { IResponseLogin } from '../utils/interfaces';
import { UserService } from '../../../core/services';
import { environment } from '../../../../environments/environment';
import { ErrorHandlerService } from '../../../shared/services';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SockectService } from '../../../core/services/socket.service';

interface LoginRequest {
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly API_URL = environment.CONNECTIOS[0].API;
  private readonly TOKEN_KEY = 'auth_token';
  private tokenSignal = signal<string | null>(this.getStoredToken());
  private http = inject(HttpClient);
  private router = inject(Router);
  private userService = inject(UserService);
  isAuthenticated = computed(() => !!this.tokenSignal());
  private readonly destroyRef = inject(DestroyRef);
  private readonly handleError = inject(ErrorHandlerService);
  private socket = inject(SockectService);
  constructor() {}

  private getStoredToken(): string | null {
    return sessionStorage.getItem(this.TOKEN_KEY);
  }

  login(credentials: LoginRequest): Observable<IResponseLogin> {
    return this.http
      .post<IResponseLogin>(`${this.API_URL}/auth/login`, credentials)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        tap((response) => {
          console.log('datos del usuario logueado', response);
          this.setToken(response.token);
          this.userService.setUser(response.usuario);
          this.socket.joinRoom();
        }),
      );
  }

  logout(): void {
    this.socket.desconectar();
    sessionStorage.removeItem(this.TOKEN_KEY);
    this.tokenSignal.set(null);
    this.userService.clearUser();
    this.router.navigate(['/auth/login']);
  }

  private setToken(token: string): void {
    sessionStorage.setItem(this.TOKEN_KEY, token);
    this.tokenSignal.set(token);
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  handleExternalLogin(response: IResponseLogin): void {
    this.setToken(response.token);
    this.userService.setUser(response.usuario);
    this.socket.joinRoom();
  }
}
