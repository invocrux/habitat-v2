import { Component, inject, input, signal } from '@angular/core';
import { NgControl } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff } from '@ng-icons/lucide';

type InputType = 'text' | 'email' | 'password' | 'number';

@Component({
  selector: 'app-form-field',
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideEye, lucideEyeOff })],
  templateUrl: './form-field.component.html',
  styleUrl: './form-field.component.scss',
})
export class FormFieldComponent {
  // Inyectamos el NgControl (FormControlName o FormControl)
  ngControl = inject(NgControl, { optional: true, self: true });

  // Inputs
  label = input.required<string>();
  type = input<InputType>('text');
  placeholder = input<string>('');
  errors = input<Record<string, string>>({});

  // Estado interno
  showPassword = signal(false);

  // Getters para acceder al control
  get control() {
    return this.ngControl?.control;
  }

  get value(): string {
    return this.control?.value || '';
  }

  get isInvalid(): boolean {
    return !!(this.control?.invalid && this.control?.touched);
  }

  get isDisabled(): boolean {
    return !!this.control?.disabled;
  }

  // Métodos del template
  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.control?.setValue(input.value);
    this.control?.markAsDirty();
  }

  onBlur(): void {
    this.control?.markAsTouched();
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
    if (!this.control?.errors) return null;

    const errorMap = this.errors();
    const errorKeys = Object.keys(this.control.errors);

    for (const key of errorKeys) {
      if (errorMap[key]) {
        return errorMap[key];
      }
    }
    return null;
  }

  getInputClasses(): string {
    const base =
      'w-full px-4 py-3 rounded-lg border bg-white text-slate-900 outline-none transition-all placeholder:text-slate-400';
    const padding = this.type() === 'password' ? 'pr-12' : '';

    if (this.isInvalid) {
      return `${base} ${padding} border-red-500 focus:ring-2 focus:ring-red-500/20`;
    }
    return `${base} ${padding} border-slate-300 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500`;
  }
}
