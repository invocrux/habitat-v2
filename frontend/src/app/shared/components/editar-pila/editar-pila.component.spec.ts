import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditarPilaComponent } from './editar-pila.component';

describe('EditarPilaComponent', () => {
  let component: EditarPilaComponent;
  let fixture: ComponentFixture<EditarPilaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditarPilaComponent],
    })
      .overrideComponent(EditarPilaComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(EditarPilaComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should parse cedulas separated by commas, spaces and new lines', () => {
    component.cedulasControl.setValue('123, 456\n789   999');

    expect(component.parsedCedulas()).toEqual(['123', '456', '789', '999']);
  });

  it('should enable continue step-by-step based on required values', () => {
    component.currentStep.set(1);
    component.cedulasControl.setValue('');
    expect(component.canContinue()).toBeFalse();

    component.cedulasControl.setValue('123');
    expect(component.canContinue()).toBeTrue();

    component.currentStep.set(2);
    component.columnaControl.setValue('');
    expect(component.canContinue()).toBeFalse();

    component.columnaControl.setValue('estado');
    expect(component.canContinue()).toBeTrue();

    component.currentStep.set(3);
    component.valorControl.setValue('');
    expect(component.canContinue()).toBeFalse();

    component.valorControl.setValue('APROBADO');
    expect(component.canContinue()).toBeTrue();
  });

  it('should advance steps and call save on last step', () => {
    spyOn(component, 'onSave');

    component.currentStep.set(1);
    component.nextStep();
    expect(component.currentStep()).toBe(2);

    component.nextStep();
    expect(component.currentStep()).toBe(3);

    component.nextStep();
    expect(component.onSave).toHaveBeenCalled();
  });

  it('should emit payload and set saving state on save', () => {
    spyOn(component.saved, 'emit');

    component.cedulasControl.setValue('123,456');
    component.columnaControl.setValue('estado');
    component.valorControl.setValue('APROBADO');
    component.currentStep.set(3);

    component.onSave();

    expect(component.isSaving()).toBeTrue();
    expect(component.saved.emit).toHaveBeenCalledWith({
      proyectoId: 'project-1',
      cedulas: ['123', '456'],
      columna: 'estado',
      valor: 'APROBADO',
    });
  });

  it('should go back one step when previousStep is called', () => {
    component.currentStep.set(3);

    component.previousStep();

    expect(component.currentStep()).toBe(2);
  });

  it('should close on backdrop click when not saving', () => {
    spyOn(component.closed, 'emit');
    const event = {
      target: {
        classList: {
          contains: (value: string) => value === 'modal-backdrop',
        },
      },
    } as unknown as MouseEvent;

    component.onBackdropClick(event);

    expect(component.closed.emit).toHaveBeenCalled();
  });
});
