import { ComponentFixture, TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { ErrorHandlerService } from '@shared/services/error-handler.service';
import { SockectService } from '@core/services/socket.service';

import { ImportProjectsModalComponent } from './import-projects-modal.component';
import { ProyectoService } from '../../services/proyecto.service';

describe('ImportProjectsModalComponent', () => {
  let component: ImportProjectsModalComponent;
  let fixture: ComponentFixture<ImportProjectsModalComponent>;

  const proyectoServiceMock = {
    importarExcel: jasmine.createSpy('importarExcel').and.returnValue(of({ idProyecto: 'p1' })),
    obtenerColumnasProyecto: jasmine.createSpy('obtenerColumnasProyecto').and.returnValue(
      of({ proyectoId: 'p1', nombreProyecto: 'Proyecto Demo', columns: [] }),
    ),
  };
  const errorHandlerMock = {
    handle: jasmine.createSpy('handle'),
  };
  const socketMock = {
    resetProgress: jasmine.createSpy('resetProgress'),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportProjectsModalComponent],
      providers: [
        { provide: ProyectoService, useValue: proyectoServiceMock },
        { provide: ErrorHandlerService, useValue: errorHandlerMock },
        { provide: SockectService, useValue: socketMock },
      ],
    })
      .overrideComponent(ImportProjectsModalComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ImportProjectsModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('proyectoId', null);
    fixture.componentRef.setInput('projectName', 'Proyecto Demo');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should validate step 1 only when file and sheet are selected', () => {
    component.currentStep.set(1);
    component.selectedFile.set(null);
    component.selectedSheet.set('');
    expect(component.canContinue()).toBeFalse();

    const file = new File(['a'], 'demo.xlsx');
    component.selectedFile.set(file);
    component.selectedSheet.set('Hoja1');
    expect(component.canContinue()).toBeTrue();
  });

  it('should require identifier in create mode at step 2', () => {
    component.currentStep.set(2);
    component.columnConfigs.set([
      {
        excelColumn: 'CEDULA',
        fieldName: 'Cedula',
        dataType: 'TEXTO' as any,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        enabled: true,
        esBasico: true,
        fase: null,
      },
    ]);

    expect(component.isAddToExistingMode()).toBeFalse();
    expect(component.canContinue()).toBeFalse();

    component.columnConfigs.update((cols) =>
      cols.map((c) => ({ ...c, esIdentificador: true })),
    );
    expect(component.canContinue()).toBeTrue();
  });

  it('should not require identifier in add-to-existing mode at step 2', () => {
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.detectChanges();

    component.currentStep.set(2);
    component.columnConfigs.set([
      {
        excelColumn: 'NOMBRE',
        fieldName: 'Nombre',
        dataType: 'TEXTO' as any,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        enabled: true,
        esBasico: true,
        fase: null,
      },
    ]);

    expect(component.isAddToExistingMode()).toBeTrue();
    expect(component.canContinue()).toBeTrue();
  });

  it('should detect if another enabled identifier already exists', () => {
    component.columnConfigs.set([
      {
        excelColumn: 'CEDULA',
        fieldName: 'Cedula',
        dataType: 'TEXTO' as any,
        esIdentificador: true,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        enabled: true,
        esBasico: true,
        fase: null,
      },
      {
        excelColumn: 'NOMBRE',
        fieldName: 'Nombre',
        dataType: 'TEXTO' as any,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        enabled: true,
        esBasico: true,
        fase: null,
      },
    ]);

    expect(component.hasOtherIdentifier('NOMBRE')).toBeTrue();
    expect(component.hasOtherIdentifier('CEDULA')).toBeFalse();
  });

  it('should call extraction methods on step navigation', () => {
    spyOn<any>(component, 'extractColumnsFromSheet');
    spyOn<any>(component, 'extractPreviewData');

    component.currentStep.set(1);
    component.nextStep();
    expect((component as any).extractColumnsFromSheet).toHaveBeenCalled();
    expect(component.currentStep()).toBe(2);

    component.nextStep();
    expect((component as any).extractPreviewData).toHaveBeenCalled();
    expect(component.currentStep()).toBe(3);
    expect(socketMock.resetProgress).toHaveBeenCalledTimes(2);
  });

  it('should compute next valid stage number from used stage sequence', () => {
    component.columnConfigs.set([
      {
        excelColumn: 'A',
        fieldName: 'A',
        dataType: 'TEXTO' as any,
        esIdentificador: false,
        definesProcess: true,
        processType: 'ETAPA' as any,
        stageNumber: 1,
        enabled: true,
        esBasico: true,
        fase: null,
      },
      {
        excelColumn: 'B',
        fieldName: 'B',
        dataType: 'TEXTO' as any,
        esIdentificador: false,
        definesProcess: true,
        processType: 'ETAPA' as any,
        stageNumber: 2,
        enabled: true,
        esBasico: true,
        fase: null,
      },
    ]);

    expect(component.nextValidStageNumber()).toBe(3);
  });

  it('should lock matching columns in add-to-existing mode', () => {
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.detectChanges();

    proyectoServiceMock.obtenerColumnasProyecto.and.returnValue(
      of({
        proyectoId: 'project-1',
        nombreProyecto: 'Proyecto Demo',
        columns: [
          {
            id: 'c1',
            fieldName: 'Cedula',
            dataType: 'NUMERO',
            fase: 'FORMULACION',
            esBasico: true,
            esIdentificador: true,
            orden: 1,
            definesProcess: false,
            processType: null,
            stageNumber: null,
          },
        ],
      }),
    );

    component.columnConfigs.set([
      {
        excelColumn: 'CEDULA',
        fieldName: 'Cedula',
        dataType: 'TEXTO' as any,
        esIdentificador: false,
        definesProcess: false,
        processType: null,
        stageNumber: null,
        enabled: true,
        esBasico: true,
        fase: null,
      },
    ]);

    (component as any).lockExistingColumnsIfNeeded();

    const [first] = component.columnConfigs();
    expect(first.locked).toBeTrue();
    expect(first.enabled).toBeTrue();
    expect(first.esIdentificador).toBeTrue();
    expect(first.dataType).toBe('NUMERO' as any);
  });
});
