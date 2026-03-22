import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { ToastService } from './toast.service';
import { ErrorHandlerService } from './error-handler.service';

describe('ErrorHandlerService', () => {
  let service: ErrorHandlerService;
  let toastMock: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    toastMock = jasmine.createSpyObj<ToastService>('ToastService', ['error']);

    TestBed.configureTestingModule({
      providers: [{ provide: ToastService, useValue: toastMock }],
    });

    service = TestBed.inject(ErrorHandlerService);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should prioritize backend message and infer title by status', () => {
    const error = new HttpErrorResponse({
      status: 401,
      error: { message: 'Credenciales inválidas' },
    });

    let completed = false;
    service.handle(error).subscribe({ complete: () => (completed = true) });

    expect(toastMock.error).toHaveBeenCalledWith({
      title: 'Error',
      message: 'Credenciales inválidas',
    });
    expect(completed).toBeTrue();
  });

  it('should map known status codes when backend message is absent', () => {
    service.handle(new HttpErrorResponse({ status: 404, error: {} })).subscribe();

    expect(toastMock.error).toHaveBeenCalledWith({
      title: 'No encontrado',
      message: 'El recurso solicitado no existe.',
    });
  });

  it('should return offline message for status 0', () => {
    service.handle(new HttpErrorResponse({ status: 0, error: {} })).subscribe();

    expect(toastMock.error).toHaveBeenCalledWith({
      title: 'Sin conexión',
      message: 'No se pudo conectar con el servidor. Verificá tu conexión a internet.',
    });
  });

  it('should fallback to generic message for unknown status', () => {
    service.handle(new HttpErrorResponse({ status: 418, error: {} })).subscribe();

    expect(toastMock.error).toHaveBeenCalledWith({
      title: 'Error',
      message: 'Ocurrió un error inesperado (código 418).',
    });
  });

  it('should handle generic javascript errors', () => {
    service.handle(new Error('Boom inesperado')).subscribe();

    expect(toastMock.error).toHaveBeenCalledWith({
      title: 'Error',
      message: 'Boom inesperado',
    });
  });
});
