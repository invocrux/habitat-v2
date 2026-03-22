import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';
import { AsistenteService } from './asistente.service';

describe('AsistenteService', () => {
  let service: AsistenteService;
  let httpMock: HttpTestingController;
  const API = environment.CONNECTIOS[0].AI_API;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AsistenteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should send chat message with context when provided', () => {
    service.sendMessage('u1', 'hola', { proyectoId: 'p1', fase: 'FORMULACION' }).subscribe();

    const req = httpMock.expectOne(`${API}/chat`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      userId: 'u1',
      mensaje: 'hola',
      contexto: { proyectoId: 'p1', fase: 'FORMULACION' },
    });
    req.flush({ success: true, data: { respuesta: 'ok', toolsEjecutadas: [], duracionMs: 12, timestamp: 't' }, timeStamp: 't' });
  });

  it('should send chat message without context', () => {
    service.sendMessage('u1', 'hola').subscribe();

    const req = httpMock.expectOne(`${API}/chat`);
    expect(req.request.body).toEqual({ userId: 'u1', mensaje: 'hola' });
    req.flush({ success: true, timeStamp: 't' });
  });

  it('should clear and get chat session', () => {
    service.clearSession('u1').subscribe();
    const clearReq = httpMock.expectOne(`${API}/chat/session`);
    expect(clearReq.request.method).toBe('DELETE');
    expect(clearReq.request.body).toEqual({ userId: 'u1' });
    clearReq.flush({ success: true });

    service.getSession('u1').subscribe();
    const getReq = httpMock.expectOne(`${API}/chat/session?userId=u1`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush({ success: true, data: { chatHistory: [] }, timeStamp: 't' });
  });
});
