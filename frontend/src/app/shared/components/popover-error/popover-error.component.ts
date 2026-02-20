import { Component, input, computed } from '@angular/core';

export interface PasswordRequirement {
  label: string;
  validator: (value: string) => boolean;
}

@Component({
  selector: 'app-popover-error',
  standalone: true,
  templateUrl: './popover-error.component.html',
  styleUrl: './popover-error.component.scss',
})
export class PopoverErrorComponent {
  // Mensaje simple para errores genéricos
  message = input<string | null>(null);

  // Para validación de contraseña con requisitos
  passwordValue = input<string>('');
  showPasswordRequirements = input<boolean>(false);

  // Requisitos de contraseña
  readonly passwordRequirements: PasswordRequirement[] = [
    { label: 'Mínimo 8 caracteres', validator: (v) => v.length >= 8 },
    { label: 'Una letra mayúscula', validator: (v) => /[A-Z]/.test(v) },
    { label: 'Un número', validator: (v) => /\d/.test(v) },
    { label: 'Un carácter especial (.@$!%*?&)', validator: (v) => /[.@$!%*?&]/.test(v) },
  ];

  // Computed: estado de cada requisito
  requirementsStatus = computed(() => {
    const value = this.passwordValue();
    return this.passwordRequirements.map((req) => ({
      label: req.label,
      passed: req.validator(value),
    }));
  });
}
