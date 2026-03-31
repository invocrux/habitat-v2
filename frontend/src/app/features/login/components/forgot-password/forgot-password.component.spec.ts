import { fakeAsync, tick, ComponentFixture, TestBed } from '@angular/core/testing';

import { ToastService } from '../../../../shared/services';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  let component: ForgotPasswordComponent;
  let fixture: ComponentFixture<ForgotPasswordComponent>;

  let toastMock: jasmine.SpyObj<ToastService>;

  beforeEach(async () => {
    toastMock = jasmine.createSpyObj<ToastService>('ToastService', ['success']);
    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [{ provide: ToastService, useValue: toastMock }],
    })
      .overrideComponent(ForgotPasswordComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not submit invalid form', () => {
    component.forgotForm.setValue({ email: '' });
    component.onSubmit();

    expect(component.isLoading()).toBeFalse();
    expect(toastMock.success).not.toHaveBeenCalled();
  });

  it('should simulate reset flow and mark success', fakeAsync(() => {
    component.forgotForm.setValue({ email: 'user@mail.com' });

    component.onSubmit();
    expect(component.isLoading()).toBeTrue();

    tick(1500);

    expect(component.isLoading()).toBeFalse();
    expect(component.isSuccess()).toBeTrue();
    expect(toastMock.success).toHaveBeenCalled();
  }));
});
