import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

import { LoginService } from './login.service';

describe('LoginService', () => {
  let service: LoginService;
  let httpMock: HttpTestingController;
  const API = environment.CONNECTIOS[0].API;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(LoginService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should register user from login with expected endpoint and payload', () => {
    const body = {
      nombre: 'Juan',
      segundoNombre: 'Carlos',
      apellido: 'Perez',
      segundoApellido: 'Lopez',
      email: 'juan@example.com',
      password: 'Secret123!',
    };

    service.registerUserfromLogin(body).subscribe();

    const req = httpMock.expectOne(`${API}/auth/registrarse`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush(null);
  });

  it('should upload password with expected endpoint and payload', () => {
    const userId = 'user-123';
    const body = { nuevaContrasena: 'NewSecret123!' };

    service.uploadPasswordUser(body, userId).subscribe();

    const req = httpMock.expectOne(`${API}/usuarios/${userId}/contrasena`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush(null);
  });
});
