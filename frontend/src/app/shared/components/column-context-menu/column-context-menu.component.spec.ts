import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  ColumnContextMenuComponent,
  ColumnContextMenuHeader,
} from './column-context-menu.component';

describe('ColumnContextMenuComponent', () => {
  let component: ColumnContextMenuComponent;
  let fixture: ComponentFixture<ColumnContextMenuComponent>;

  const defaultHeader: ColumnContextMenuHeader = {
    id: 'campo-1',
    key: 'nombre',
    label: 'Nombre',
    esIdentificador: false,
    esBasico: false,
    definesProcess: false,
    processType: null,
    stageNumber: null,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ColumnContextMenuComponent],
    })
      .overrideComponent(ColumnContextMenuComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ColumnContextMenuComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('position', { x: 100, y: 200 });
    fixture.componentRef.setInput('header', defaultHeader);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit deleteColumn and closed when onDelete is called', () => {
    spyOn(component.deleteColumn, 'emit');
    spyOn(component.closed, 'emit');

    component.onDelete();

    expect(component.deleteColumn.emit).toHaveBeenCalledWith(defaultHeader);
    expect(component.closed.emit).toHaveBeenCalled();
  });

  it('should emit editColumn and closed when onEdit is called', () => {
    spyOn(component.editColumn, 'emit');
    spyOn(component.closed, 'emit');

    component.onEdit();

    expect(component.editColumn.emit).toHaveBeenCalledWith(defaultHeader);
    expect(component.closed.emit).toHaveBeenCalled();
  });

  it('should emit closed on document click', () => {
    spyOn(component.closed, 'emit');

    component.onDocumentClick();

    expect(component.closed.emit).toHaveBeenCalled();
  });

  it('should emit closed on document contextmenu', () => {
    spyOn(component.closed, 'emit');

    component.onDocumentContextMenu();

    expect(component.closed.emit).toHaveBeenCalled();
  });

  it('should emit closed on escape key', () => {
    spyOn(component.closed, 'emit');

    component.onEscapeKey();

    expect(component.closed.emit).toHaveBeenCalled();
  });

  it('should not propagate click event on menu click', () => {
    const mockEvent = new MouseEvent('click');
    spyOn(mockEvent, 'stopPropagation');

    component.onMenuClick(mockEvent);

    expect(mockEvent.stopPropagation).toHaveBeenCalled();
  });
});
