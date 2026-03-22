import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HomeComponent } from './home.component';
import { HeaderService } from '../../../../shared/services';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let headerService: jasmine.SpyObj<HeaderService>;

  beforeEach(async () => {
    headerService = jasmine.createSpyObj<HeaderService>('HeaderService', ['set']);

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [{ provide: HeaderService, useValue: headerService }],
    })
      .overrideComponent(HomeComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should set page header on init', () => {
    expect(headerService.set).toHaveBeenCalledWith({
      title: 'Inicio',
      subtitle: 'Resumen operativo del sistema',
    });
  });

  it('should store filtered rows', () => {
    const rows = [{ beneficiario: 'A', proyecto: 'P' }];

    component.onFilteredData(rows);

    expect(component.filteredRows()).toEqual(rows);
  });

  it('should export filtered rows to csv when available', () => {
    const exportCsvSpy = spyOn<any>(component, 'exportToCSV');
    const exportExcelSpy = spyOn<any>(component, 'exportToExcel');
    const rows = [{ beneficiario: 'Filtered', proyecto: 'Proyecto filtrado' }];
    component.filteredRows.set(rows);

    component.onExport('csv');

    expect(exportCsvSpy).toHaveBeenCalledWith(rows);
    expect(exportExcelSpy).not.toHaveBeenCalled();
  });

  it('should export all rows to excel when there is no filter', () => {
    const exportCsvSpy = spyOn<any>(component, 'exportToCSV');
    const exportExcelSpy = spyOn<any>(component, 'exportToExcel');

    component.onExport('excel');

    expect(exportExcelSpy).toHaveBeenCalledWith(component.tableRows);
    expect(exportCsvSpy).not.toHaveBeenCalled();
  });

  it('should log when creating a new project', () => {
    const consoleSpy = spyOn(console, 'log');

    component.onNuevoProyecto();

    expect(consoleSpy).toHaveBeenCalledWith('Crear nuevo proyecto');
  });

  it('should log when importing data', () => {
    const consoleSpy = spyOn(console, 'log');

    component.onImport();

    expect(consoleSpy).toHaveBeenCalledWith(
      'Importar datos - abrir modal o componente de importación',
    );
  });
});
