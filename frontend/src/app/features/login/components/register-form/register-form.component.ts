import { ToastService } from './../../../../shared/services/toast.service';
import { Component, inject, OnDestroy, signal } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FormFieldComponent } from '../../../../shared/components';
import { LoginService } from '../../services/login.service';
import { NewUserRegister } from '../../utils/new-user.mapper';

@Component({
  selector: 'app-register-form',
  imports: [ReactiveFormsModule, FormFieldComponent, RouterLink],
  templateUrl: './register-form.component.html',
  styleUrl: './register-form.component.scss',
})
export class RegisterFormComponent implements OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private loginService = inject(LoginService);
  private readonly alertToast = inject(ToastService);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  registerForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    segundoNombre: [''],
    apellido: ['', [Validators.required]],
    segundoApellido: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]],
  });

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

    // Validar que las contraseñas coincidan
    const { password, confirmPassword } = this.registerForm.getRawValue();
    if (password !== confirmPassword) {
      this.errorMessage.set('Las contraseñas no coinciden');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    console.log('Registrando usuario:', this.registerForm.getRawValue());

    // this.loginService.registerUserfromLogin(NewUserRegister.handle(this.registerForm.getRawValue()))

    setTimeout(() => {
      this.alertToast.success();
      this.isLoading.set(false);
      this.router.navigate(['/auth/login']);
    }, 1500);
  }

  ngOnDestroy(): void {
    throw new Error('Method not implemented.');
  }
}
