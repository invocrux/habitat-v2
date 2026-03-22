import { fakeAsync, tick, ComponentFixture, TestBed } from '@angular/core/testing';

import { ContactSupportComponent } from './contact-support.component';

describe('ContactSupportComponent', () => {
  let component: ContactSupportComponent;
  let fixture: ComponentFixture<ContactSupportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactSupportComponent],
    })
      .overrideComponent(ContactSupportComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ContactSupportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not submit invalid form', () => {
    component.contactForm.setValue({
      fullName: '',
      email: '',
      subject: '',
      message: '',
    });

    component.onSubmit();

    expect(component.isLoading()).toBeFalse();
    expect(component.isSuccess()).toBeFalse();
  });

  it('should submit valid form and mark success', fakeAsync(() => {
    component.contactForm.setValue({
      fullName: 'Ana Lopez',
      email: 'ana@mail.com',
      subject: 'technical',
      message: 'Necesito ayuda con la importacion',
    });

    component.onSubmit();
    expect(component.isLoading()).toBeTrue();

    tick(1500);

    expect(component.isLoading()).toBeFalse();
    expect(component.isSuccess()).toBeTrue();
  }));

  it('should reset form and success flag', () => {
    component.isSuccess.set(true);
    component.contactForm.patchValue({ fullName: 'Ana' });

    component.resetForm();

    expect(component.isSuccess()).toBeFalse();
    expect(component.contactForm.get('fullName')?.value).toBeNull();
  });
});
