import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { environment } from '../../../../environments/environment';

import { GoogleAuthService } from './google-auth.service';
import { AuthService } from './auth.service';
import { ErrorHandlerService } from '../../../shared/services';

describe('GoogleAuthService', () => {
  let service: GoogleAuthService;
  let httpMock: HttpTestingController;
  let authServiceMock: jasmine.SpyObj<AuthService>;
  let routerMock: jasmine.SpyObj<Router>;
  let errorHandlerMock: { handle: jasmine.Spy };

  const API = environment.CONNECTIOS[0].API;
  const SCRIPT_ID = 'google-gsi-script';

  const mockCodeClient = {
    requestCode: jasmine.createSpy('requestCode'),
  };
  let capturedCallback: ((response: { code: string; scope: string }) => void) | null = null;

  const mockGoogle = {
    accounts: {
      oauth2: {
        initCodeClient: jasmine.createSpy('initCodeClient').and.callFake((config: any) => {
          capturedCallback = config.callback;
          return mockCodeClient;
        }),
      },
    },
  };

  beforeEach(() => {
    authServiceMock = jasmine.createSpyObj<AuthService>('AuthService', ['handleExternalLogin']);
    routerMock = jasmine.createSpyObj<Router>('Router', ['navigate']);
    errorHandlerMock = {
      handle: jasmine.createSpy('handle').and.returnValue(EMPTY),
    };

    (window as any).google = mockGoogle;
    mockGoogle.accounts.oauth2.initCodeClient.calls.reset();
    mockCodeClient.requestCode.calls.reset();
    capturedCallback = null;

    const existingScript = document.getElementById(SCRIPT_ID);
    if (existingScript) {
      existingScript.remove();
    }

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: ErrorHandlerService, useValue: errorHandlerMock },
      ],
    });

    service = TestBed.inject(GoogleAuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    const existingScript = document.getElementById(SCRIPT_ID);
    if (existingScript) {
      existingScript.remove();
    }
    delete (window as any).google;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize google client when script is already present', async () => {
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    document.head.appendChild(script);

    await service.initialize();

    expect(mockGoogle.accounts.oauth2.initCodeClient).toHaveBeenCalled();
    expect(service.sdkReady()).toBeTrue();
  });

  it('should append script and initialize client on script load', async () => {
    const initializePromise = service.initialize();

    const script = document.getElementById(SCRIPT_ID) as HTMLScriptElement;
    expect(script).toBeTruthy();

    script.onload?.(new Event('load'));
    await initializePromise;

    expect(mockGoogle.accounts.oauth2.initCodeClient).toHaveBeenCalled();
    expect(service.sdkReady()).toBeTrue();
  });

  it('should call requestCode when signIn is triggered after initialization', async () => {
    const initializePromise = service.initialize();
    const script = document.getElementById(SCRIPT_ID) as HTMLScriptElement;
    script.onload?.(new Event('load'));
    await initializePromise;

    service.signIn();

    expect(mockCodeClient.requestCode).toHaveBeenCalled();
  });

  it('should not request code when sdk is not ready', () => {
    spyOn(console, 'error');

    service.signIn();

    expect(mockCodeClient.requestCode).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });

  it('should authenticate with backend and navigate home when code callback succeeds', async () => {
    const initializePromise = service.initialize();
    const script = document.getElementById(SCRIPT_ID) as HTMLScriptElement;
    script.onload?.(new Event('load'));
    await initializePromise;

    const response = {
      token: 'google-jwt',
      usuario: {
        id: 'u1',
        email: 'google@mail.com',
        nombre: 'Google',
        apellido: 'User',
        rolId: 'r1',
        photoUrl: '',
      },
    };

    capturedCallback?.({ code: 'auth-code', scope: 'email profile' });

    const req = httpMock.expectOne(`${API}/auth/google`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ code: 'auth-code' });
    req.flush(response);

    expect(authServiceMock.handleExternalLogin).toHaveBeenCalledWith(response);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/home']);
    expect(service.isLoading()).toBeFalse();
  });

  it('should route backend error through error handler and stop loading', async () => {
    const initializePromise = service.initialize();
    const script = document.getElementById(SCRIPT_ID) as HTMLScriptElement;
    script.onload?.(new Event('load'));
    await initializePromise;

    capturedCallback?.({ code: 'bad-code', scope: 'email profile' });

    const req = httpMock.expectOne(`${API}/auth/google`);
    req.flush({ message: 'invalid code' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorHandlerMock.handle).toHaveBeenCalled();
    expect(authServiceMock.handleExternalLogin).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
    expect(service.isLoading()).toBeFalse();
  });
});
