import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { environment } from '../../../../environments/environment';

import { AuthService } from './auth.service';
import { UserService } from '../../../core/services';
import { SockectService } from '../../../core/services/socket.service';
import { ErrorHandlerService } from '../../../shared/services';
import { IResponseLogin } from '../utils/interfaces';


describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let routerMock: jasmine.SpyObj<Router>;
  let userServiceMock: jasmine.SpyObj<UserService>;
  let socketMock: jasmine.SpyObj<SockectService>;
  let errorHandlerMock: { handle: jasmine.Spy };
  const API = environment.CONNECTIOS[0].API;
  const TOKEN_KEY = 'auth_token';

  beforeEach(() => {
    sessionStorage.clear();

    routerMock = jasmine.createSpyObj<Router>('Router', ['navigate']);
    userServiceMock = jasmine.createSpyObj<UserService>('UserService', ['setUser', 'clearUser']);
    socketMock = jasmine.createSpyObj<SockectService>('SockectService', ['joinRoom', 'desconectar']);
    errorHandlerMock = {
      handle: jasmine.createSpy('handle').and.returnValue(EMPTY),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerMock },
        { provide: UserService, useValue: userServiceMock },
        { provide: SockectService, useValue: socketMock },
        { provide: ErrorHandlerService, useValue: errorHandlerMock },
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should login and set token, user and socket room', () => {
    const credentials = { email: 'test@mail.com', password: 'Secret123!' };
    const response: IResponseLogin = {
      token: 'jwt-token',
      usuario: {
        id: 'user-1',
        email: 'test@mail.com',
        nombre: 'Juan',
        apellido: 'Perez',
        rolId: 'role-1',
        photoUrl: '',
      },
    };

    service.login(credentials).subscribe((result) => {
      expect(result).toEqual(response);
    });

    const req = httpMock.expectOne(`${API}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(credentials);
    req.flush(response);

    expect(service.getToken()).toBe('jwt-token');
    expect(sessionStorage.getItem(TOKEN_KEY)).toBe('jwt-token');
    expect(service.isAuthenticated()).toBeTrue();
    expect(userServiceMock.setUser).toHaveBeenCalledWith(response.usuario);
    expect(socketMock.joinRoom).toHaveBeenCalled();
  });

  it('should route login errors through ErrorHandlerService and complete stream', () => {
    const credentials = { email: 'test@mail.com', password: 'bad-password' };
    let completed = false;
    let emitted = false;

    service.login(credentials).subscribe({
      next: () => {
        emitted = true;
      },
      complete: () => {
        completed = true;
      },
    });

    const req = httpMock.expectOne(`${API}/auth/login`);
    req.flush({ message: 'invalid credentials' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorHandlerMock.handle).toHaveBeenCalled();
    expect(emitted).toBeFalse();
    expect(completed).toBeTrue();
    expect(userServiceMock.setUser).not.toHaveBeenCalled();
    expect(socketMock.joinRoom).not.toHaveBeenCalled();
  });

  it('should logout and clear auth state and navigate to login', () => {
    sessionStorage.setItem(TOKEN_KEY, 'jwt-token');

    service.logout();

    expect(socketMock.desconectar).toHaveBeenCalled();
    expect(userServiceMock.clearUser).toHaveBeenCalled();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/auth/login']);
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('should handle external login like normal login side effects', () => {
    const response: IResponseLogin = {
      token: 'external-token',
      usuario: {
        id: 'user-2',
        email: 'external@mail.com',
        nombre: 'Ana',
        apellido: null,
        rolId: 'role-2',
        photoUrl: 'https://photo.example/user.png',
      },
    };

    service.handleExternalLogin(response);

    expect(service.getToken()).toBe('external-token');
    expect(sessionStorage.getItem(TOKEN_KEY)).toBe('external-token');
    expect(service.isAuthenticated()).toBeTrue();
    expect(userServiceMock.setUser).toHaveBeenCalledWith(response.usuario);
    expect(socketMock.joinRoom).toHaveBeenCalled();
  });
});
