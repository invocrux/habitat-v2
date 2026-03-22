import { TestBed } from '@angular/core/testing';

import { ToastService } from './toast.service';
import { ExportService } from './export.service';

describe('ExportService', () => {
  let service: ExportService;
  let toastMock: jasmine.SpyObj<ToastService>;

  const exportData = {
    filename: 'reporte',
    columns: [
      { key: 'nombre', label: 'Nombre' },
      { key: 'edad', label: 'Edad' },
    ],
    rows: [{ nombre: 'Ana', edad: 25 }],
  };

  beforeEach(() => {
    toastMock = jasmine.createSpyObj<ToastService>('ToastService', ['success', 'error']);

    TestBed.configureTestingModule({
      providers: [{ provide: ToastService, useValue: toastMock }],
    });

    service = TestBed.inject(ExportService);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should export csv and show success toast', () => {
    service.exportToCsv(exportData);

    expect(toastMock.success).toHaveBeenCalled();
  });

  it('should export xlsx and show success toast', () => {
    service.exportToExcel(exportData);

    expect(toastMock.success).toHaveBeenCalled();
  });

  it('should show error toast when export fails', () => {
    spyOn<any>(service, 'createWorksheet').and.throwError('worksheet failed');
    spyOn(console, 'error');

    service.exportToCsv(exportData);

    expect(toastMock.error).toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });
});
