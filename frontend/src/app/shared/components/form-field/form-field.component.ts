import { Component, input, signal, computed } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff } from '@ng-icons/lucide';
import { PopoverErrorComponent } from '../popover-error/popover-error.component';

type InputType = 'text' | 'email' | 'password' | 'number';

@Component({
  selector: 'app-form-field',
  imports: [NgIcon, ReactiveFormsModule, PopoverErrorComponent],
  viewProviders: [provideIcons({ lucideEye, lucideEyeOff })],
  templateUrl: './form-field.component.html',
  styleUrl: './form-field.component.scss',
})
export class FormFieldComponent {
  // Inputs
  control = input.required<FormControl>();
  label = input<string>('');
  type = input<InputType>('text');
  placeholder = input<string>('');
  errors = input<Record<string, string>>({});
  
  // Para habilitar la validación visual de requisitos de contraseña
  showPasswordRequirements = input<boolean>(false);

  // Estado interno
  showPassword = signal(false);

  get isInvalid(): boolean {
    const ctrl = this.control();
    return ctrl.invalid && ctrl.touched;
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  getInputType(): string {
    if (this.type() === 'password') {
      return this.showPassword() ? 'text' : 'password';
    }
    return this.type();
  }

  getErrorMessage(): string | null {
    const ctrl = this.control();
    if (!ctrl.errors) return null;

    const errorMap = this.errors();
    const errorKeys = Object.keys(ctrl.errors);

    for (const key of errorKeys) {
      if (errorMap[key]) {
        return errorMap[key];
      }
    }
    return null;
  }

  // Determina si mostrar el popover de requisitos de contraseña
  get shouldShowPasswordRequirements(): boolean {
    const ctrl = this.control();
    return (
      this.showPasswordRequirements() &&
      this.type() === 'password' &&
      ctrl.touched &&
      ctrl.errors?.['contrasenaInsegura']
    );
  }

  get passwordValue(): string {
    return this.control().value || '';
  }

  getInputClasses(): string {
    const base = 'w-full px-4 py-3 rounded-lg border bg-white text-slate-900 outline-none transition-all placeholder:text-slate-400';
    const padding = this.type() === 'password' ? 'pr-12' : '';

    if (this.isInvalid) {
      return `${base} ${padding} border-red-500 focus:ring-2 focus:ring-red-500/20`;
    }
    return `${base} ${padding} border-slate-300 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500`;
  }
}
