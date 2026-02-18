import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideSend, lucideCircleHelp, lucideFileText, lucideMessageSquare, lucideCircleCheckBig } from '@ng-icons/lucide';
import { FormFieldComponent } from '../../../../shared/components';

@Component({
  selector: 'app-contact-support',
  imports: [ReactiveFormsModule, FormFieldComponent, RouterLink, NgIcon],
  viewProviders: [provideIcons({ lucideArrowLeft, lucideSend, lucideCircleHelp, lucideFileText, lucideMessageSquare, lucideCircleCheckBig })],
  templateUrl: './contact-support.component.html',
  styleUrl: './contact-support.component.scss'
})
export class ContactSupportComponent {
  private fb = inject(FormBuilder);

  isLoading = signal(false);
  isSuccess = signal(false);
  errorMessage = signal<string | null>(null);

  subjectOptions = [
    { value: 'technical', label: 'Soporte Técnico' },
    { value: 'sales', label: 'Consultas Comerciales' },
    { value: 'bug', label: 'Reportar un Error' },
    { value: 'other', label: 'Otro' }
  ];

  contactForm = this.fb.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    subject: ['', [Validators.required]],
    message: ['', [Validators.required, Validators.minLength(10)]]
  });

  get fullNameControl(): FormControl {
    return this.contactForm.get('fullName') as FormControl;
  }

  get emailControl(): FormControl {
    return this.contactForm.get('email') as FormControl;
  }

  get subjectControl(): FormControl {
    return this.contactForm.get('subject') as FormControl;
  }

  get messageControl(): FormControl {
    return this.contactForm.get('message') as FormControl;
  }

  onSubmit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    // TODO: Llamar al servicio de contacto
    console.log('Enviando mensaje:', this.contactForm.getRawValue());

    // Simular envío
    setTimeout(() => {
      this.isLoading.set(false);
      this.isSuccess.set(true);
    }, 1500);
  }

  resetForm(): void {
    this.contactForm.reset();
    this.isSuccess.set(false);
  }
}
