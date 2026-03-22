import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { ProyectoService } from './proyecto.service';

describe('ProyectoService', () => {
  let service: ProyectoService;
  let httpMock: HttpTestingController;
  const API = environment.CONNECTIOS[0].API;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ProyectoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should list proyectos with GET', () => {
    service.listarProyectos().subscribe();

    const req = httpMock.expectOne(`${API}/proyectos`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('should import excel with POST payload', () => {
    const body = {
      nombre: 'Proyecto',
      columnMappings: [],
      data: [],
    } as any;

    service.importarExcel(body).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/importar`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ idProyecto: 'p1' });
  });

  it('should delete proyecto with DELETE', () => {
    service.eliminarProyecto('p1').subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/p1`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ message: 'ok' });
  });

  it('should update proyecto with PATCH', () => {
    const body = { nombre: 'Nuevo nombre' };

    service.actualizarProyecto('p1', body).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/p1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(body);
    req.flush({
      id: 'p1',
      nombre: 'Nuevo nombre',
      estado: 'FORMULACION',
      totalBeneficiarios: 0,
      creadoBy: 'u1',
      fechaCreacion: '2026-01-01',
      fechaActualizacion: '2026-01-02',
    });
  });

  it('should duplicate proyecto with default empty body', () => {
    service.duplicarProyecto('p1').subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/p1/duplicar`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({ idProyecto: 'p2' });
  });

  it('should duplicate proyecto with provided body', () => {
    const body = { nuevoNombre: 'Proyecto Copia' };

    service.duplicarProyecto('p1', body).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/p1/duplicar`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ idProyecto: 'p2' });
  });
});
