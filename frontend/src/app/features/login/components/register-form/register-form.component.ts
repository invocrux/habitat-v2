import { ToastService } from './../../../../shared/services/toast.service';
import { ErrorHandlerService } from './../../../../shared/services/error-handler.service';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FormFieldComponent } from '../../../../shared/components';
import { LoginService } from '../../services/login.service';
import { NewUserRegister } from '../../utils/new-user.mapper';
import { catchError, finalize } from 'rxjs';

@Component({
  selector: 'app-register-form',
  imports: [ReactiveFormsModule, FormFieldComponent, RouterLink],
  templateUrl: './register-form.component.html',
  styleUrl: './register-form.component.scss',
})
export class RegisterFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly loginService = inject(LoginService);
  private readonly toast = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  registerForm = this.fb.nonNullable.group(
    {
      nombre: ['', [Validators.required]],
      segundoNombre: [''],
      apellido: ['', [Validators.required]],
      segundoApellido: [''],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, this.contrasenaSeguraValidator()]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [this.passwordsMatchValidator()] }
  );

  // Getters para los controles
  get nombreControl(): FormControl {
    return this.registerForm.get('nombre') as FormControl;
  }

  get segundoNombreControl(): FormControl {
    return this.registerForm.get('segundoNombre') as FormControl;
  }

  get apellidoControl(): FormControl {
    return this.registerForm.get('apellido') as FormControl;
  }

  get segundoApellidoControl(): FormControl {
    return this.registerForm.get('segundoApellido') as FormControl;
  }

  get emailControl(): FormControl {
    return this.registerForm.get('email') as FormControl;
  }

  get passwordControl(): FormControl {
    return this.registerForm.get('password') as FormControl;
  }

  get confirmPasswordControl(): FormControl {
    return this.registerForm.get('confirmPassword') as FormControl;
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.loginService
      .registerUserfromLogin(
        NewUserRegister.handle(this.registerForm.getRawValue()),
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.errorHandler.handle),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe(() => {
        this.toast.success({
          title: 'Registro exitoso',
          message: 'Tu cuenta fue creada. Ahora podés iniciar sesión.',
        });
        this.router.navigate(['/auth/login']);
      });
  }

  contrasenaSeguraValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;

      const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[.@$!%*?&])[A-Za-z\d.@$!%*?&]{8,}$/;
      return regex.test(value) ? null : { contrasenaInsegura: true };
    };
  }

  passwordsMatchValidator(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const password = group.get('password')?.value;
      const confirmPassword = group.get('confirmPassword')?.value;

      if (!password || !confirmPassword) return null;

      if (password !== confirmPassword) {
        group.get('confirmPassword')?.setErrors({ passwordsMismatch: true });
        return { passwordsMismatch: true };
      }

      return null;
    };
  }
}
