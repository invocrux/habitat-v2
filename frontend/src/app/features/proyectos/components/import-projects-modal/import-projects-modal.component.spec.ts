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
    obtenerValoresIdentificador: jasmine.createSpy('obtenerValoresIdentificador').and.returnValue(
      of({ identifierFieldName: null, values: [] }),
    ),
  };
  const errorHandlerMock = {
    handle: jasmine.createSpy('handle'),
  };
  const socketMock = {
    resetProgress: jasmine.createSpy('resetProgress'),
    progreso: jasmine.createSpy('progreso').and.returnValue(0),
    mensaje: jasmine.createSpy('mensaje').and.returnValue(''),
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

  it('should not allow import without file', () => {
    component.selectedFile.set(null);
    expect(component.canImport()).toBeFalse();
  });

  it('should not allow import without project name in create mode', () => {
    const file = new File(['a'], 'demo.xlsx');
    component.selectedFile.set(file);
    component.sheetControl.setValue('Hoja1');
    component.projectNameControl.setValue('');
    expect(component.canImport()).toBeFalse();
  });

  it('should allow import with file, sheet, and project name in create mode', () => {
    const file = new File(['a'], 'demo.xlsx');
    component.selectedFile.set(file);
    component.sheetControl.setValue('Hoja1');
    component.projectNameControl.setValue('Mi Proyecto');
    expect(component.canImport()).toBeTrue();
  });

  it('should be in add-to-existing mode when proyectoId is provided', () => {
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.detectChanges();
    expect(component.isAddToExistingMode()).toBeTrue();
  });

  it('should require duplicate action when duplicates exist in add-to-existing mode', () => {
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.detectChanges();

    const file = new File(['a'], 'demo.xlsx');
    component.selectedFile.set(file);
    component.sheetControl.setValue('Hoja1');
    component.duplicateCheckResult.set({
      duplicates: [{ value: 'DOC001', fase: 'FORMULACION' }],
      newRecords: ['DOC002'],
      totalExcel: 2,
    });

    // Sin seleccionar acción
    expect(component.canImport()).toBeFalse();

    // Al seleccionar acción
    component.selectedDuplicateAction.set('OMITIR');
    expect(component.canImport()).toBeTrue();
  });

  it('should allow import in add-to-existing mode with no duplicates', () => {
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.detectChanges();

    const file = new File(['a'], 'demo.xlsx');
    component.selectedFile.set(file);
    component.sheetControl.setValue('Hoja1');
    component.duplicateCheckResult.set(null);

    expect(component.canImport()).toBeTrue();
  });

  it('should not show sheet selector when only one sheet', () => {
    component.sheets.set([{ value: 'Hoja1', label: 'Hoja1' }]);
    expect(component.showSheetSelector()).toBeFalse();
  });

  it('should not allow import while isPreparingFile is true', () => {
    const file = new File(['a'], 'demo.xlsx');
    component.selectedFile.set(file);
    component.sheetControl.setValue('Hoja1');
    component.projectNameControl.setValue('Mi Proyecto');
    component.isPreparingFile.set(true);
    expect(component.canImport()).toBeFalse();
  });

  it('should allow import once isPreparingFile clears (new-project mode)', () => {
    const file = new File(['a'], 'demo.xlsx');
    component.selectedFile.set(file);
    component.sheetControl.setValue('Hoja1');
    component.projectNameControl.setValue('Mi Proyecto');
    component.isPreparingFile.set(false);
    expect(component.canImport()).toBeTrue();
  });

  it('should clear isPreparingFile when removeFile is called', () => {
    component.isPreparingFile.set(true);
    component.removeFile();
    expect(component.isPreparingFile()).toBeFalse();
  });

  it('should not allow import while isPreparingFile is true even in add-to-existing mode', () => {
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.detectChanges();

    const file = new File(['a'], 'demo.xlsx');
    component.selectedFile.set(file);
    component.sheetControl.setValue('Hoja1');
    component.isPreparingFile.set(true);
    expect(component.canImport()).toBeFalse();
  });

  it('should show sheet selector when multiple sheets', () => {
    component.sheets.set([
      { value: 'Hoja1', label: 'Hoja1' },
      { value: 'Hoja2', label: 'Hoja2' },
    ]);
    expect(component.showSheetSelector()).toBeTrue();
  });

  it('should emit null on import to existing project', () => {
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.detectChanges();

    const importedValues: Array<{ id: string; nombre: string } | null> = [];
    const sub = component.imported.subscribe((val) => importedValues.push(val));

    // manually trigger the private subscribe
    proyectoServiceMock.importarExcel.and.returnValue(of({ idProyecto: 'p1' }));
    // workbook must be set so the guard doesn't early-return; Sheets is empty so buildColumnMappings returns []
    (component as any).workbook = { Sheets: {}, SheetNames: [] };
    (component as any).importToExistingProject();

    expect(importedValues).toEqual([null]);
    sub.unsubscribe();
  });
});
