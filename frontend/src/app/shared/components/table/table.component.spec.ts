import { ComponentFixture, TestBed } from '@angular/core/testing';
import { fakeAsync, tick } from '@angular/core/testing';

import { TableComponent } from './table.component';

describe('TableComponent', () => {
  let component: TableComponent;
  let fixture: ComponentFixture<TableComponent>;

  const headers = [
    { key: 'nombre', label: 'Nombre' },
    { key: 'estado', label: 'Estado' },
  ];

  const rows = [
    { id: 'row-1', nombre: 'Ana', estado: 'Activo' },
    { id: 'row-2', nombre: 'Luis', estado: 'Inactivo' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableComponent],
    })
    .compileComponents();

    fixture = TestBed.createComponent(TableComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('headers', headers);
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('editable', true);

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should mark table dirty when a cell value changes', () => {
    const control = component.getCellControl(0, 'nombre');

    control.setValue('Ana Maria');

    expect(component.isDirty()).toBeTrue();
  });

  it('should clear dirty state when edited value returns to original', () => {
    const control = component.getCellControl(0, 'nombre');

    control.setValue('Ana Maria');
    expect(component.isDirty()).toBeTrue();

    control.setValue('Ana');
    expect(component.isDirty()).toBeFalse();
  });

  it('should emit only modified rows on manual save', () => {
    spyOn(component.dataSaveRequested, 'emit');
    component.getCellControl(0, 'nombre').setValue('Ana Maria');

    component.onManualSave();

    expect(component.isSaving()).toBeTrue();
    expect(component.saveStatus()).toBe('saving');
    expect(component.dataSaveRequested.emit).toHaveBeenCalledWith([
      { id: 'row-1', nombre: 'Ana Maria' },
    ]);
  });

  it('should reset save state and clear dirty tracking on success', fakeAsync(() => {
    component.getCellControl(0, 'nombre').setValue('Ana Maria');
    component.onManualSave();

    component.setSaveStatus('success');

    expect(component.isSaving()).toBeFalse();
    expect(component.isDirty()).toBeFalse();
    expect(component.lastError()).toBeNull();
    expect(component.saveStatus()).toBe('success');

    tick(3000);
    expect(component.saveStatus()).toBe('idle');
  }));

  it('should keep error details when save fails', () => {
    component.onManualSave();

    component.setSaveStatus('error', 'Error al guardar');

    expect(component.isSaving()).toBeFalse();
    expect(component.saveStatus()).toBe('error');
    expect(component.lastError()).toBe('Error al guardar');
  });
});
