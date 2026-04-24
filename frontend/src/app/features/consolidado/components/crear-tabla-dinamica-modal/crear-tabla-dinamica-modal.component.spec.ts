import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { SelectedProjectService } from '@core/services/selected-project.service';
import { FasesService } from '@features/fases/services/fases.service';
import { ConsolidadoService } from '../../services/consolidado.service';

import { CrearTablaDinamicaModalComponent } from './crear-tabla-dinamica-modal.component';

describe('CrearTablaDinamicaModalComponent', () => {
  let component: CrearTablaDinamicaModalComponent;
  let fixture: ComponentFixture<CrearTablaDinamicaModalComponent>;
  let consolidadoServiceMock: jasmine.SpyObj<ConsolidadoService>;

  beforeEach(async () => {
    const fasesServiceMock = jasmine.createSpyObj<FasesService>('FasesService', ['obtenerColumnasProyecto']);
    fasesServiceMock.obtenerColumnasProyecto.and.returnValue(
      of({
        proyectoId: 'p1',
        nombreProyecto: 'Proyecto Demo',
        columns: [
          {
            id: 'c1',
            fieldName: 'Formulador',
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
            fieldName: 'Estado',
            dataType: 'LIST',
            fase: 'FORMULACION',
            esBasico: false,
            esIdentificador: false,
            orden: 2,
            definesProcess: false,
            processType: null,
            stageNumber: null,
            opciones: ['APTA', 'NO APTA'],
          },
        ],
      }),
    );

    consolidadoServiceMock = jasmine.createSpyObj<ConsolidadoService>(
      'ConsolidadoService',
      ['obtenerValoresUnicosCampo', 'calcularCantidad'],
    );

    consolidadoServiceMock.obtenerValoresUnicosCampo.and.callFake((_, columnaId: string) => {
      if (columnaId === 'c1') {
        return of({ valores: ['Camilo R', 'Kevin B'], tieneVacios: false });
      }
      return of({ valores: ['APTA', 'NO APTA'], tieneVacios: false });
    });
    consolidadoServiceMock.calcularCantidad.and.returnValue(of({ cantidad: 5 }));

    await TestBed.configureTestingModule({
      imports: [CrearTablaDinamicaModalComponent],
      providers: [
        provideNoopAnimations(),
        { provide: FasesService, useValue: fasesServiceMock },
        { provide: ConsolidadoService, useValue: consolidadoServiceMock },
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
    expect(component.availableColumns().length).toBe(2);
  });

  it('should require responsible column and value in step 2', fakeAsync(() => {
    component.seleccionarModo('RESPONSABLE');
    component.nextStep();

    expect(component.currentStep()).toBe(2);
    expect(component.canContinue()).toBeFalse();

    component.seleccionarColumnaResponsable('c1');
    tick();

    expect(component.responsableValues().length).toBe(2);

    component.seleccionarValorResponsable('Camilo R');
    expect(component.canContinue()).toBeTrue();
  }));

  it('should add row and emit payload for project mode', fakeAsync(() => {
    const emitSpy = spyOn(component.confirmed, 'emit');

    component.seleccionarModo('PROYECTO');
    component.nextStep();

    component.tableNameControl.setValue('Tabla General');
    component.draftNameControl.setValue('Habilitados');

    component.toggleColumnaBorrador('c2');
    tick();

    component.selectedValuesByColumn.set({ c2: ['APTA'] });
    component.draftCantidad.set(5);

    component.agregarNuevaFila();
    expect(component.filasConstruidas().length).toBe(1);

    component.onConfirm();

    expect(emitSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        tableName: 'Tabla General',
        tipo: 'AGREGACION',
        config: jasmine.objectContaining({
          modoConstruccion: 'PROYECTO',
        }),
      }),
    );
  }));

  it('should load saved row into draft when editing from context menu', fakeAsync(() => {
    component.seleccionarModo('PROYECTO');
    component.nextStep();
    component.tableNameControl.setValue('Tabla General');
    component.draftNameControl.setValue('Habilitados');
    component.toggleColumnaBorrador('c2');
    tick();
    component.selectedValuesByColumn.set({ c2: ['APTA', 'NO APTA'] });
    component.draftCantidad.set(5);
    component.agregarNuevaFila();
    expect(component.filasConstruidas().length).toBe(1);

    component.onFilaContextMenu({ preventDefault: () => {} } as unknown as MouseEvent, 0);
    component.onContextEditar();
    tick();

    expect(component.filasConstruidas().length).toBe(0);
    expect(component.draftNameControl.value).toBe('Habilitados');
    expect(component.selectedColumnIds()).toEqual(['c2']);
    expect(component.selectedValuesByColumn()['c2']).toEqual(['APTA', 'NO APTA']);
    tick(300);
    expect(component.draftCantidad()).toBe(5);
  }));
});
