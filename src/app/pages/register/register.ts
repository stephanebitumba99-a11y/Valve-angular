import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { LoginService } from '../../services/login-service';
import { RegisterData, RegisterService } from '../../services/register-service';

// Adaptez cette liste à vos promotions réelles
const PROMOTIONS = ['L1', 'L2', 'L3', 'M1', 'M2', 'Doctorat 1', 'Doctorat 2', 'Doctorat 3'];

type Champ = keyof RegisterData;

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const p = group.get('password')?.value;
  const c = group.get('password_confirmation')?.value;
  return p && c && p !== c ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule,RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.html',
})
export class Register {
  private readonly fb = inject(FormBuilder);
  private readonly registerService = inject(RegisterService);
  private readonly loginService = inject(LoginService);
  private readonly router = inject(Router);

  readonly promotions = PROMOTIONS;

  readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(255)]],
      first_name: ['', [Validators.required, Validators.maxLength(255)]],
      gender: ['homme' as 'homme' | 'femme', Validators.required],
      promotion: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      password_confirmation: ['', Validators.required],
    },
    { validators: passwordsMatch }
  );

  readonly showPassword = signal(false);
  readonly showConfirm = signal(false);
  readonly loading = signal(false);
  readonly submitted = signal(false);
  readonly globalError = signal('');
  readonly serverErrors = signal<Partial<Record<Champ, string>>>({});

  errorOf(name: Champ): string {
    const server = this.serverErrors()[name];
    if (server) return server;

    const c = this.form.controls[name];
    if (!(c.touched || this.submitted())) return '';

    if (c.hasError('required')) return 'Ce champ est obligatoire.';
    if (c.hasError('email')) return 'Adresse email invalide.';
    if (c.hasError('minlength')) return 'Minimum 8 caractères.';
    if (name === 'password_confirmation' && this.form.hasError('mismatch')) {
      return 'Les mots de passe ne correspondent pas.';
    }
    return '';
  }

  submit(): void {
    if (this.loading()) return;

    this.submitted.set(true);
    this.globalError.set('');
    this.serverErrors.set({});

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const data = this.form.getRawValue();

    this.registerService
      .register(data)
      .pipe(
        // Connexion automatique juste après l'inscription
        switchMap(() => this.loginService.login(data.email, data.password, false)),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: () => this.router.navigate(['/valves']),
        error: (err) => this.handleError(err),
      });
  }

  private handleError(err: { status: number; error?: { errors?: Record<string, string[]> } }): void {
    if (err.status === 422 && err.error?.errors) {
      const erreurs: Partial<Record<Champ, string>> = {};
      for (const [champ, messages] of Object.entries(err.error.errors)) {
        // « password » porte aussi l'erreur de confirmation côté Laravel
        erreurs[(champ === 'password' && messages[0].includes('confirmation')
          ? 'password_confirmation'
          : champ) as Champ] = this.traduire(messages[0]);
      }
      this.serverErrors.set(erreurs);
      this.globalError.set('Certains champs sont invalides. Vérifiez le formulaire.');
    } else if (err.status === 429) {
      this.globalError.set('Trop de tentatives. Réessayez dans une minute.');
    } else if (err.status === 0) {
      this.globalError.set('Impossible de joindre le serveur.');
    } else {
      this.globalError.set('Une erreur est survenue. Réessayez.');
    }
  }

  private traduire(msg: string): string {
    if (/already been taken/i.test(msg)) return 'Cette adresse est déjà utilisée.';
    if (/confirmation/i.test(msg)) return 'Les mots de passe ne correspondent pas.';
    if (/at least 8/i.test(msg)) return 'Minimum 8 caractères.';
    return msg;
  }
}