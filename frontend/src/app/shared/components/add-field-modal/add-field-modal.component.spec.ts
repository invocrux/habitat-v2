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

  it('should auto-fill stage number when ETAPA is selected', () => {
    component.definesProcessControl.setValue(true);
    component.processTypeControl.setValue(Process.ETAPA);

    expect(component.showStageNumber()).toBeTrue();
    expect(component.stageNumberControl.value).toBe('3');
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
});
