import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EMPTY, of } from 'rxjs';

import { ErrorHandlerService } from '../../../../shared/services/error-handler.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { LoginService } from '../../services/login.service';
import { RegisterFormComponent } from './register-form.component';

describe('RegisterFormComponent', () => {
  let component: RegisterFormComponent;
  let fixture: ComponentFixture<RegisterFormComponent>;

  const loginServiceMock = {
    registerUserfromLogin: jasmine.createSpy('registerUserfromLogin').and.returnValue(of(null)),
  };
  const routerMock = jasmine.createSpyObj<Router>('Router', ['navigate']);
  const toastMock = jasmine.createSpyObj<ToastService>('ToastService', ['success']);
  const errorHandlerMock = {
    handle: jasmine.createSpy('handle').and.returnValue(EMPTY),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterFormComponent],
      providers: [
        { provide: LoginService, useValue: loginServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: ToastService, useValue: toastMock },
        { provide: ErrorHandlerService, useValue: errorHandlerMock },
      ],
    })
      .overrideComponent(RegisterFormComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(RegisterFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should validate secure password format', () => {
    const validator = component.contrasenaSeguraValidator();
    expect(validator({ value: 'abc' } as any)).toEqual({ contrasenaInsegura: true });
    expect(validator({ value: 'Strong1!' } as any)).toBeNull();
  });

  it('should detect password mismatch', () => {
    const group = {
      get: (name: string) => ({
        value: name === 'password' ? 'Aaa12345!' : 'Aaa99999!',
        setErrors: jasmine.createSpy('setErrors'),
      }),
    } as any;

    const result = component.passwordsMatchValidator()(group);
    expect(result).toEqual({ passwordsMismatch: true });
  });

  it('should submit valid form, show toast and navigate', () => {
    component.registerForm.setValue({
      nombre: 'Ana',
      segundoNombre: '',
      apellido: 'Lopez',
      segundoApellido: '',
      email: 'ana@mail.com',
      password: 'Strong1!',
      confirmPassword: 'Strong1!',
    });

    component.onSubmit();

    expect(loginServiceMock.registerUserfromLogin).toHaveBeenCalled();
    expect(toastMock.success).toHaveBeenCalled();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/auth/login']);
    expect(component.isLoading()).toBeFalse();
  });
});
