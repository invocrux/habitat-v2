import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, of, Subject } from 'rxjs';

import { SelectedProjectService } from '@core/services/selected-project.service';
import { ErrorHandlerService } from '@shared/services/error-handler.service';
import { ExportService } from '@shared/services/export.service';
import { HeaderService } from '@shared/services/header.service';
import { ToastService } from '@shared/services/toast.service';
import { SupabaseRealtimeService } from '@core/services/supabase-realtime.service';

import { FaseLayoutComponent } from './fase-layout.component';
import { FasesService } from '../../services/fases.service';
import { AddFieldData } from '@shared/components/add-field-modal/add-field-modal.component';
import { Process } from '@features/proyectos/utils/proyecto.interface';

describe('FaseLayoutComponent', () => {
  let component: FaseLayoutComponent;
  let fixture: ComponentFixture<FaseLayoutComponent>;

  const routeData$ = new Subject<Record<string, unknown>>();
  const selectedProject$ = new Subject<unknown>();
  const projectIdSignal = signal<string | null>('project-1');
  const realtimeChangeSignal = signal<any>(null);

  const fasesServiceMock = {
    obtenerBeneficiarios: jasmine.createSpy('obtenerBeneficiarios'),
    actualizarCeldas: jasmine.createSpy('actualizarCeldas'),
    agregarCampo: jasmine.createSpy('agregarCampo'),
    actualizarCampo: jasmine.createSpy('actualizarCampo'),
    eliminarCampo: jasmine.createSpy('eliminarCampo'),
    reordenarCampos: jasmine.createSpy('reordenarCampos'),
    editarPila: jasmine.createSpy('editarPila'),
    cambiarFase: jasmine.createSpy('cambiarFase'),
    getHistorial: jasmine.createSpy('getHistorial'),
  };

  const selectedProjectServiceMock = {
    projectId: projectIdSignal,
    selectedProject$: selectedProject$.asObservable(),
  };

  const headerServiceMock = { set: jasmine.createSpy('set') };
  const errorHandlerMock = {
    handle: jasmine.createSpy('handle').and.returnValue(EMPTY),
  };
  const toastMock = {
    success: jasmine.createSpy('success'),
    warning: jasmine.createSpy('warning'),
    error: jasmine.createSpy('error'),
  };
  const exportServiceMock = {
    exportToCsv: jasmine.createSpy('exportToCsv'),
    exportToExcel: jasmine.createSpy('exportToExcel'),
  };
  const realtimeServiceMock = {
    beneficiariosChanged: realtimeChangeSignal,
    suscribirACambiosBeneficiarios: jasmine.createSpy('suscribirACambiosBeneficiarios'),
    desuscribir: jasmine.createSpy('desuscribir'),
  };

  beforeEach(async () => {
    projectIdSignal.set('project-1');
    realtimeChangeSignal.set(null);

    fasesServiceMock.obtenerBeneficiarios.and.returnValue(EMPTY);
    fasesServiceMock.obtenerBeneficiarios.calls.reset();
    fasesServiceMock.actualizarCeldas.calls.reset();
    fasesServiceMock.agregarCampo.calls.reset();
    fasesServiceMock.actualizarCampo.calls.reset();
    fasesServiceMock.eliminarCampo.calls.reset();
    fasesServiceMock.reordenarCampos.calls.reset();
    fasesServiceMock.editarPila.calls.reset();
    fasesServiceMock.cambiarFase.calls.reset();
    fasesServiceMock.getHistorial.calls.reset();
    headerServiceMock.set.calls.reset();
    errorHandlerMock.handle.calls.reset();
    toastMock.success.calls.reset();
    toastMock.warning.calls.reset();
    toastMock.error.calls.reset();
    exportServiceMock.exportToCsv.calls.reset();
    exportServiceMock.exportToExcel.calls.reset();
    realtimeServiceMock.suscribirACambiosBeneficiarios.calls.reset();
    realtimeServiceMock.desuscribir.calls.reset();

    await TestBed.configureTestingModule({
      imports: [FaseLayoutComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { data: routeData$.asObservable() } },
        { provide: HeaderService, useValue: headerServiceMock },
        { provide: FasesService, useValue: fasesServiceMock },
        { provide: SelectedProjectService, useValue: selectedProjectServiceMock },
        { provide: ErrorHandlerService, useValue: errorHandlerMock },
        { provide: ToastService, useValue: toastMock },
        { provide: ExportService, useValue: exportServiceMock },
        { provide: SupabaseRealtimeService, useValue: realtimeServiceMock },
      ],
    })
      .overrideComponent(FaseLayoutComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(FaseLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should set error and stop loading when there is no selected project', () => {
    projectIdSignal.set(null);

    component.loadBeneficiarios();

    expect(component.isLoading()).toBeFalse();
    expect(component.error()).toBe('No hay un proyecto seleccionado');
    expect(fasesServiceMock.obtenerBeneficiarios).not.toHaveBeenCalled();
  });

  it('should load beneficiarios and map headers/rows correctly', () => {
    const response = {
      nombreProyecto: 'Proyecto Demo',
      headers: [
        {
          id: 'h1',
          fieldName: 'cedula',
          dataType: 'TEXTO',
          esBasico: true,
          orden: 1,
          esIdentificador: true,
          definesProcess: false,
          processType: null,
          stageNumber: null,
        },
      ],
      rows: [{ id: 'b1', valores: { cedula: '123456' } }],
      total: 1,
      page: 1,
      limit: 100,
    };
    fasesServiceMock.obtenerBeneficiarios.and.returnValue(of(response));

    component.loadBeneficiarios();

    expect(fasesServiceMock.obtenerBeneficiarios).toHaveBeenCalledWith({
      proyectoId: 'project-1',
      fase: 'FORMULACION',
      page: 1,
      limit: 100,
    });
    expect(component.nombreProyecto()).toBe('Proyecto Demo');
    expect(component.rows()).toEqual([{ id: 'b1', cedula: '123456' }]);
    expect(component.headers()[0].key).toBe('cedula');
    expect(component.totalItems()).toBe(1);
    expect(realtimeServiceMock.suscribirACambiosBeneficiarios).toHaveBeenCalledWith('project-1');
    expect(component.isLoading()).toBeFalse();
  });

  it('should clear pending changes and refresh data on refresh action', () => {
    component.hasPendingChanges.set(true);
    spyOn(component, 'loadBeneficiarios');

    component.onRefresh();

    expect(component.hasPendingChanges()).toBeFalse();
    expect(component.loadBeneficiarios).toHaveBeenCalled();
  });

  it('should set table error state when saving without selected project', () => {
    projectIdSignal.set(null);
    const tableSpy = { setSaveStatus: jasmine.createSpy('setSaveStatus') };
    (component as any).beneficiariosTable = () => tableSpy;

    component.onSaveChanges([{ id: 'b1', cedula: '123' }]);

    expect(tableSpy.setSaveStatus).toHaveBeenCalledWith('error', 'No hay proyecto seleccionado');
    expect(fasesServiceMock.actualizarCeldas).not.toHaveBeenCalled();
  });

  it('should send normalized payload and set success state after save', () => {
    const tableSpy = { setSaveStatus: jasmine.createSpy('setSaveStatus') };
    (component as any).beneficiariosTable = () => tableSpy;
    fasesServiceMock.actualizarCeldas.and.returnValue(of({ updated: 1, errors: [] }));

    component.onSaveChanges([{ id: 'b1', edad: 18, activo: true, observacion: null } as any]);

    expect(fasesServiceMock.actualizarCeldas).toHaveBeenCalledWith({
      proyectoId: 'project-1',
      celdas: [
        {
          beneficiarioId: 'b1',
          cambios: {
            edad: '18',
            activo: 'true',
            observacion: '',
          },
        },
      ],
    });
    expect(tableSpy.setSaveStatus).toHaveBeenCalledWith('success');
    expect(toastMock.success).toHaveBeenCalled();
  });

  it('should unsubscribe from realtime service on destroy', () => {
    component.ngOnDestroy();

    expect(realtimeServiceMock.desuscribir).toHaveBeenCalled();
  });

  // ─── Edit column ─────────────────────────────────────────────────────────────

  it('should open edit column modal with the selected header', () => {
    const header = {
      id: 'campo-1',
      key: 'estado',
      label: 'Estado',
      esIdentificador: false,
      esBasico: false,
      definesProcess: false,
      processType: null as null,
      stageNumber: null as null,
    };

    component.onEditColumnRequested(header);

    expect(component.showEditColumnModal()).toBeTrue();
    expect(component.columnToEdit()).toEqual(header);
    expect(component.showColumnContextMenu()).toBeFalse();
  });

  it('should close edit column modal and clear state', () => {
    component.showEditColumnModal.set(true);
    component.columnToEdit.set({
      id: 'campo-1', key: 'estado', label: 'Estado',
      esIdentificador: false, esBasico: false, definesProcess: false, processType: null, stageNumber: null,
    });

    component.onEditColumnModalClosed();

    expect(component.showEditColumnModal()).toBeFalse();
    expect(component.columnToEdit()).toBeNull();
  });

  it('should compute columnEditData from columnToEdit', () => {
    component.columnToEdit.set({
      id: 'campo-99',
      key: 'etapa',
      label: 'Etapa del proceso',
      esIdentificador: false,
      esBasico: false,
      definesProcess: true,
      processType: 'ETAPA',
      stageNumber: 3,
    });

    const editData = component.columnEditData();
    expect(editData).toEqual({
      campoId: 'campo-99',
      fieldName: 'Etapa del proceso',
      definesProcess: true,
      processType: Process.ETAPA,
      stageNumber: 3,
    });
  });

  it('should route to onFieldUpdated when AddFieldData contains campoId', () => {
    const editColumnModalSpy = { finishSaving: jasmine.createSpy('finishSaving') };
    (component as any).editColumnModal = () => editColumnModalSpy;
    fasesServiceMock.actualizarCampo.and.returnValue(of({ fieldName: 'Estado renombrado' }));

    component.onFieldAdded({
      campoId: 'campo-1',
      proyectoId: 'project-1',
      fase: 'FORMULACION',
      fieldName: 'Estado renombrado',
      dataType: 'TEXTO' as any,
      defaultValue: null,
      definesProcess: false,
      processType: null,
      stageNumber: null,
      displacedField: null,
      listOptions: [],
    });

    expect(fasesServiceMock.actualizarCampo).toHaveBeenCalledWith(
      'project-1',
      'campo-1',
      jasmine.objectContaining({ fieldName: 'Estado renombrado' }),
    );
    expect(editColumnModalSpy.finishSaving).toHaveBeenCalled();
    expect(toastMock.success).toHaveBeenCalled();
  });

  it('should route to onFieldCreated when AddFieldData has no campoId', () => {
    const addFieldModalSpy = { finishSaving: jasmine.createSpy('finishSaving') };
    (component as any).addFieldModal = () => addFieldModalSpy;
    fasesServiceMock.agregarCampo.and.returnValue(of({ fieldName: 'Nuevo campo' }));

    component.onFieldAdded({
      proyectoId: 'project-1',
      fase: 'FORMULACION',
      fieldName: 'Nuevo campo',
      dataType: 'TEXTO' as any,
      defaultValue: null,
      definesProcess: false,
      processType: null,
      stageNumber: null,
      displacedField: null,
      listOptions: [],
    });

    expect(fasesServiceMock.agregarCampo).toHaveBeenCalled();
    expect(addFieldModalSpy.finishSaving).toHaveBeenCalled();
    expect(toastMock.success).toHaveBeenCalled();
  });
});
