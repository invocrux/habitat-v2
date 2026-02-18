import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideCircleCheckBig } from '@ng-icons/lucide';
import { AlertComponent, FormFieldComponent } from '../../../../shared/components';
import { ToastService } from '../../../../shared/services';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, FormFieldComponent, AlertComponent, RouterLink, NgIcon],
  viewProviders: [provideIcons({ lucideArrowLeft, lucideCircleCheckBig })],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private readonly alertToast = inject(ToastService);

  isLoading = signal(false);
  isSuccess = signal(false);
  errorMessage = signal<string | null>(null);

  forgotForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  get emailControl(): FormControl {
    return this.forgotForm.get('email') as FormControl;
  }

  onSubmit(): void {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    // TODO: Llamar al AuthService.forgotPassword()
    const { email } = this.forgotForm.getRawValue();
    console.log('Enviando instrucciones a:', email);

    // Simular llamada al API
    setTimeout(() => {
      this.isLoading.set(false);
      this.alertToast.success();
      this.isSuccess.set(true);
    }, 1500);
  }
}
