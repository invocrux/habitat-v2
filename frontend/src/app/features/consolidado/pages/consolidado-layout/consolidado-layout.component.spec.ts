import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { HeaderService } from '@shared/services/header.service';
import { SelectedProjectService } from '@core/services/selected-project.service';
import { ConsolidadoService } from '../../services/consolidado.service';
import { ToastService } from '@shared/services/toast.service';
import { ExportService } from '@shared/services/export.service';

import { ConsolidadoLayoutComponent } from './consolidado-layout.component';

describe('ConsolidadoLayoutComponent', () => {
  let component: ConsolidadoLayoutComponent;
  let fixture: ComponentFixture<ConsolidadoLayoutComponent>;
  let headerServiceMock: jasmine.SpyObj<HeaderService>;

  const selectedProject$ = new Subject<unknown>();

  beforeEach(async () => {
    headerServiceMock = jasmine.createSpyObj<HeaderService>('HeaderService', ['set']);

    await TestBed.configureTestingModule({
      imports: [ConsolidadoLayoutComponent],
      providers: [
        { provide: HeaderService, useValue: headerServiceMock },
        {
          provide: SelectedProjectService,
          useValue: { projectId: () => null, selectedProject$: selectedProject$.asObservable() },
        },
        {
          provide: ConsolidadoService,
          useValue: {
            listarTablas: jasmine.createSpy('listarTablas'),
            crearTabla: jasmine.createSpy('crearTabla'),
            actualizarTabla: jasmine.createSpy('actualizarTabla'),
            eliminarTabla: jasmine.createSpy('eliminarTabla'),
          },
        },
        { provide: ToastService, useValue: { success: jasmine.createSpy(), error: jasmine.createSpy(), warning: jasmine.createSpy() } },
        { provide: ExportService, useValue: { exportToCsv: jasmine.createSpy(), exportToExcel: jasmine.createSpy() } },
      ],
    })
      .overrideComponent(ConsolidadoLayoutComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ConsolidadoLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should configure header on init', () => {
    expect(headerServiceMock.set).toHaveBeenCalledWith({
      title: 'Consolidado',
      subtitle: 'Vista consolidada para crear y gestionar tablas dinamicas.',
    });
  });
});
