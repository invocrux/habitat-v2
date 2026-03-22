import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalFooterComponent } from './modal-footer.component';

describe('ModalFooterComponent', () => {
  let component: ModalFooterComponent;
  let fixture: ComponentFixture<ModalFooterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalFooterComponent],
    })
      .overrideComponent(ModalFooterComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ModalFooterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit cancel, back and next when not saving', () => {
    spyOn(component.cancel, 'emit');
    spyOn(component.back, 'emit');
    spyOn(component.next, 'emit');

    component.onCancel();
    component.onBack();
    component.onNext();

    expect(component.cancel.emit).toHaveBeenCalled();
    expect(component.back.emit).toHaveBeenCalled();
    expect(component.next.emit).toHaveBeenCalled();
  });

  it('should not emit actions while saving', () => {
    fixture.componentRef.setInput('isSaving', true);
    fixture.detectChanges();
    spyOn(component.cancel, 'emit');
    spyOn(component.back, 'emit');
    spyOn(component.next, 'emit');

    component.onCancel();
    component.onBack();
    component.onNext();

    expect(component.cancel.emit).not.toHaveBeenCalled();
    expect(component.back.emit).not.toHaveBeenCalled();
    expect(component.next.emit).not.toHaveBeenCalled();
  });

  it('should compute disabled state from canContinue and isSaving', () => {
    fixture.componentRef.setInput('canContinue', false);
    fixture.componentRef.setInput('isSaving', false);
    fixture.detectChanges();
    expect(component.isDisabled()).toBeTrue();

    fixture.componentRef.setInput('canContinue', true);
    fixture.componentRef.setInput('isSaving', true);
    fixture.detectChanges();
    expect(component.isDisabled()).toBeTrue();

    fixture.componentRef.setInput('canContinue', true);
    fixture.componentRef.setInput('isSaving', false);
    fixture.detectChanges();
    expect(component.isDisabled()).toBeFalse();
  });
});
