import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { SelectedProjectService } from '@core/services/selected-project.service';
import { FasesService } from '@features/fases/services/fases.service';

import { CrearTablaDinamicaModalComponent } from './crear-tabla-dinamica-modal.component';

describe('CrearTablaDinamicaModalComponent', () => {
  let component: CrearTablaDinamicaModalComponent;
  let fixture: ComponentFixture<CrearTablaDinamicaModalComponent>;

  beforeEach(async () => {
    const fasesServiceMock = jasmine.createSpyObj<FasesService>('FasesService', ['obtenerColumnasProyecto']);
    fasesServiceMock.obtenerColumnasProyecto.and.returnValue(
      of({
        proyectoId: 'p1',
        nombreProyecto: 'Proyecto Demo',
        columns: [
          {
            id: 'c1',
            fieldName: 'Nombre Proyecto',
            dataType: 'TEXTO',
            fase: 'FORMULACION',
            esBasico: false,
            esIdentificador: false,
            orden: 1,
            definesProcess: false,
            processType: null,
            stageNumber: null,
            opciones: [],
          },
          {
            id: 'c2',
            fieldName: 'Monto Facturado',
            dataType: 'NUMERO',
            fase: 'FACTURACION',
            esBasico: false,
            esIdentificador: false,
            orden: 2,
            definesProcess: false,
            processType: null,
            stageNumber: null,
            opciones: [],
          },
        ],
      }),
    );

    await TestBed.configureTestingModule({
      imports: [CrearTablaDinamicaModalComponent],
      providers: [
        provideNoopAnimations(),
        { provide: FasesService, useValue: fasesServiceMock },
        { provide: SelectedProjectService, useValue: { projectId: () => 'p1' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CrearTablaDinamicaModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start with empty selection', () => {
    expect(component.selectedColumns().length).toBe(0);
  });

  it('should add and remove columns', () => {
    const group = component.availableGroups()[0];
    const column = group.columns[0];

    component.addColumn(group, column);
    expect(component.selectedColumns().some((item) => item.id === column.id)).toBeTrue();

    component.removeColumn(column.id);
    expect(component.selectedColumns().some((item) => item.id === column.id)).toBeFalse();
  });

  it('should not emit confirmed without valid name', () => {
    const emitSpy = spyOn(component.confirmed, 'emit');
    component.selectedColumns.set([{ id: 'c1', label: 'Nombre Proyecto', fase: 'FORMULACION' }]);

    component.onConfirm();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('should emit confirmed with tableName when form is valid', () => {
    const emitSpy = spyOn(component.confirmed, 'emit');
    component.nameControl.setValue('Mi Tabla');
    component.selectedColumns.set([{ id: 'c1', label: 'Nombre Proyecto', fase: 'FORMULACION' }]);

    component.onConfirm();

    expect(emitSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({ tableName: 'Mi Tabla' }),
    );
  });

  it('should filter groups by search term', () => {
    component.searchTerm.set('monto');
    const filtered = component.filteredGroups();

    expect(filtered.length).toBe(1);
    expect(filtered[0].key).toBe('FACTURACION');
  });

  it('should toggle group collapse', () => {
    expect(component.isGroupCollapsed('FORMULACION')).toBeFalse();

    component.toggleGroup('FORMULACION');
    expect(component.isGroupCollapsed('FORMULACION')).toBeTrue();

    component.toggleGroup('FORMULACION');
    expect(component.isGroupCollapsed('FORMULACION')).toBeFalse();
  });
});
