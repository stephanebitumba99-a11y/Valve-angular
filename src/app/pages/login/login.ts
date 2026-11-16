import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoginService } from '../../services/login-service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(LoginService);
  private readonly router = inject(Router);

  showPassword = false;
  loading = false;
  error = '';

  form = this.fb.nonNullable.group({
    identifiant: ['', Validators.required],
    password: ['', Validators.required],
    remember: [false],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = '';

    const { identifiant, password, remember } = this.form.getRawValue();

    this.auth.login(identifiant, password, remember).subscribe({
      next: (res) => {
        this.loading = false;
        this.router.navigate([res.user.role === 'admin' ? '/admin' : '/valves']);
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 422) {
          this.error = err.error?.errors?.email?.[0] ?? 'Identifiants incorrects.';
        } else if (err.status === 429) {
          this.error = 'Trop de tentatives. Réessayez dans une minute.';
        } else {
          this.error = 'Impossible de joindre le serveur.';
        }
      },
    });
  }
}