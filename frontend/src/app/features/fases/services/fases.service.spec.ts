import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

import { FasesService } from './fases.service';

describe('FasesService', () => {
  let service: FasesService;
  let httpMock: HttpTestingController;
  const API = environment.CONNECTIOS[0].API;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(FasesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should request beneficiarios with POST and body', () => {
    const body = {
      proyectoId: 'project-1',
      fase: 'FORMULACION',
      page: 1,
      limit: 100,
      filtros: { cedula: ['123'] },
    };

    service.obtenerBeneficiarios(body as any).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/beneficiarios`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({
      nombreProyecto: 'Proyecto 1',
      headers: [],
      rows: [],
      total: 0,
      page: 1,
      limit: 100,
    });
  });

  it('should send bulk edit request with PUT', () => {
    const body = {
      proyectoId: 'project-1',
      cedulas: ['123', '456'],
      columna: 'estado',
      valor: 'APROBADO',
    };

    service.editarPila(body).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/beneficiarios/bulk-edit`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush({ modified: 2, notFound: [] });
  });

  it('should send add field request with POST', () => {
    const proyectoId = 'project-1';
    const body = {
      fase: 'FORMULACION',
      fieldName: 'nuevoCampo',
      dataType: 'TEXTO',
      defaultValue: null,
      definesProcess: false,
      processType: null,
      stageNumber: null,
      displacedField: null,
      listOptions: [],
    };

    service.agregarCampo(proyectoId, body).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/${proyectoId}/campos`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ id: 'field-1', fieldName: 'nuevoCampo' });
  });

  it('should request historial with GET', () => {
    const beneficiarioId = 'benef-1';

    service.getHistorial(beneficiarioId).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/beneficiarios/${beneficiarioId}/historial`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('should send change phase request with POST', () => {
    const body = {
      proyectoId: 'project-1',
      cedulas: ['123'],
      faseDestino: 'EJECUCION',
    };

    service.cambiarFase(body).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/beneficiarios/cambiar-fase`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ moved: 1, notFound: [], faseOrigen: 'FORMULACION', faseDestino: 'EJECUCION' });
  });

  it('should send manual cell update request with PATCH', () => {
    const body = {
      proyectoId: 'project-1',
      celdas: [
        {
          beneficiarioId: 'benef-1',
          cambios: { nombre: 'Juan' },
        },
      ],
    };

    service.actualizarCeldas(body).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/beneficiarios/celdas`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(body);
    req.flush({ updated: 1, errors: [] });
  });

  it('should send update field request with PATCH', () => {
    const proyectoId = 'project-1';
    const campoId = 'campo-99';
    const body = {
      fieldName: 'Estado renombrado',
      definesProcess: false,
      processType: null,
      stageNumber: null,
      displacedField: null,
      listOptions: [],
    };

    service.actualizarCampo(proyectoId, campoId, body).subscribe();

    const req = httpMock.expectOne(`${API}/proyectos/${proyectoId}/campos/${campoId}`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(body);
    req.flush({ id: campoId, fieldName: 'Estado renombrado' });
  });
});
