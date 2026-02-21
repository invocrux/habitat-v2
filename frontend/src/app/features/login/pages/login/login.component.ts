import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { FormFieldComponent } from '../../../../shared/components';
import { catchError, finalize } from 'rxjs';
import { ErrorHandlerService } from '../../../../shared/services';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GoogleAuthService } from '../../services/google-auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, FormFieldComponent, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private readonly handleError = inject(ErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);
  readonly googleAuth = inject(GoogleAuthService);

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  // Getters para pasar los controles al FormFieldComponent
  get emailControl(): FormControl {
    return this.loginForm.get('email') as FormControl;
  }

  get passwordControl(): FormControl {
    return this.loginForm.get('password') as FormControl;
  }

  ngOnInit() {
    this.googleAuth.initialize();
  }

  loginWithGoogle(): void {
    this.googleAuth.signIn();
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.getRawValue();

    this.authService
      .login({ email: email!, password: password! })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(this.handleError.handle),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe(() => this.router.navigate(['/home']));
  }

}
