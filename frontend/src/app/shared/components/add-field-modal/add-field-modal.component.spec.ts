import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddFieldModalComponent } from './add-field-modal.component';
import { DataType, Process } from '../../../features/proyectos/utils/proyecto.interface';

describe('AddFieldModalComponent', () => {
  let component: AddFieldModalComponent;
  let fixture: ComponentFixture<AddFieldModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddFieldModalComponent],
    })
      .overrideComponent(AddFieldModalComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AddFieldModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('proyectoId', 'project-1');
    fixture.componentRef.setInput('fase', 'FORMULACION');
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('nextAvailableStage', 3);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should validate step 1 with required name and data type', () => {
    component.currentStep.set(1);
    component.fieldNameControl.setValue('');
    component.dataTypeControl.setValue('');
    expect(component.canContinue()).toBeFalse();

    component.fieldNameControl.setValue('Fecha de ingreso');
    component.dataTypeControl.setValue(DataType.FECHA);
    expect(component.canContinue()).toBeTrue();
  });

  it('should move to process step and require process type when defines process is enabled', () => {
    component.fieldNameControl.setValue('Fase proceso');
    component.dataTypeControl.setValue(DataType.TEXTO);

    component.definesProcessControl.setValue(true);

    expect(component.currentStep()).toBe(2);
    expect(component.canContinue()).toBeFalse();
  });

  it('should show stage number input and require value when ETAPA is selected', () => {
    component.definesProcessControl.setValue(true);
    component.processTypeControl.setValue(Process.ETAPA);

    expect(component.showStageNumber()).toBeTrue();
    // No auto-fill — user must enter the stage number manually
    expect(component.stageNumberControl.value).toBe('');
    // canContinue is false until stage number is provided
    expect(component.canContinue()).toBeFalse();
    // Entering a valid stage number unblocks the step
    component.stageNumberControl.setValue('2');
    expect(component.canContinue()).toBeTrue();
  });

  it('should emit saved payload and set saving state on save', () => {
    spyOn(component.saved, 'emit');

    component.fieldNameControl.setValue('Campo nuevo');
    component.dataTypeControl.setValue(DataType.NUMERO);
    component.definesProcessControl.setValue(true);
    component.processTypeControl.setValue(Process.ETAPA);
    component.stageNumberControl.setValue('4');

    component.onSave();

    expect(component.isSaving()).toBeTrue();
    expect(component.saved.emit).toHaveBeenCalledWith({
      proyectoId: 'project-1',
      fase: 'FORMULACION',
      fieldName: 'Campo nuevo',
      dataType: DataType.NUMERO,
      defaultValue: null,
      definesProcess: true,
      processType: Process.ETAPA,
      stageNumber: 4,
      displacedField: null,
      listOptions: [],
    });
  });

  it('should not close modal while saving', () => {
    spyOn(component.closed, 'emit');
    component.isSaving.set(true);

    component.onClose();

    expect(component.closed.emit).not.toHaveBeenCalled();
  });

  it('should reset saving state when finishSaving is called', () => {
    component.isSaving.set(true);

    component.finishSaving();

    expect(component.isSaving()).toBeFalse();
  });

  // ─── Edit mode ───────────────────────────────────────────────────────────────

  describe('edit mode', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('mode', 'edit');
      fixture.componentRef.setInput('editData', {
        campoId: 'campo-abc',
        fieldName: 'Fecha ingreso',
        definesProcess: false,
        processType: null,
        stageNumber: null,
      });
      fixture.detectChanges();
    });

    it('should allow continue on step 1 with only a valid name (no dataType required)', () => {
      component.currentStep.set(1);
      component.fieldNameControl.setValue('Fecha ingreso');
      // dataType is intentionally empty — edit mode should not require it
      component.dataTypeControl.setValue('');

      expect(component.canContinue()).toBeTrue();
    });

    it('should prefill fieldName from editData when modal opens', () => {
      // prefillForEdit is called via effect when isOpen=true & mode=edit
      expect(component.fieldNameControl.value).toBe('Fecha ingreso');
    });

    it('should include campoId in the saved payload', () => {
      spyOn(component.saved, 'emit');

      component.fieldNameControl.setValue('Fecha ingreso editada');
      // Ensure form is valid (no process step)
      component.definesProcessControl.setValue(false);

      component.onSave();

      expect(component.isSaving()).toBeTrue();
      const emittedData = (component.saved.emit as jasmine.Spy).calls.mostRecent().args[0];
      expect(emittedData.campoId).toBe('campo-abc');
      expect(emittedData.fieldName).toBe('Fecha ingreso editada');
    });

    it('should prefill process fields when editData defines process', () => {
      fixture.componentRef.setInput('editData', {
        campoId: 'campo-xyz',
        fieldName: 'Etapa actual',
        definesProcess: true,
        processType: Process.ETAPA,
        stageNumber: 2,
      });
      fixture.detectChanges();

      // Give setTimeout(0) a chance to run
      // definesProcessControl.setValue(true) should have fired
      expect(component.definesProcess()).toBeTrue();
    });
  });
});
