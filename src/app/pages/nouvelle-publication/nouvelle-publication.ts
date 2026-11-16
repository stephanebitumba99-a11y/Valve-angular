import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { NouvellePublicationService } from '../../services/nouvelle-publication-service';

const MAX_MB = 5; // doit correspondre à max:5120 côté Laravel
const MAX_BYTES = MAX_MB * 1024 * 1024;
const EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'];
const ACCEPT = EXTENSIONS.map((e) => '.' + e).join(',');

// Modifiez ces listes selon vos valeurs réelles
const CATEGORIES = [
  'Communiqué officiel du Rectorat',
  "Horaires d'Examens",
  'Délibérations',
  'Finances',
  'Avis académique',
  'Administration',
];

const CIBLES = [
  'Tous les étudiants (Toutes promotions confondues)',
  'L1',
  'L2',
  'L3',
  'M1',
  'M2',
];

const URGENCES = [
  { value: 'Standard', titre: 'Standard', sous: 'Affichage régulier', style: 'standard' },
  { value: 'Important', titre: 'Important', sous: "Bandeau d'information", style: 'important' },
  { value: 'Urgent', titre: 'Urgent', sous: 'Notification prioritaire', style: 'urgent' },
];

/** Valeurs de départ, réutilisées pour vider le formulaire */
const INITIAL_VALUES = {
  titre: '',
  reference: '',
  category: CATEGORIES[0],
  etudiant_cible: CIBLES[0],
  degre_urgence: 'Standard',
  texte: '',
};

type Champ = 'titre' | 'reference' | 'category' | 'etudiant_cible' | 'degre_urgence' | 'texte';
type ErreursServeur = Partial<Record<Champ | 'piece_jointe', string>>;

@Component({
  selector: 'app-nouvelle-publication',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nouvelle-publication.html',
})
export class NouvellePublication {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(NouvellePublicationService);
  private readonly router = inject(Router);

  readonly maxMb = MAX_MB;
  readonly accept = ACCEPT;
  readonly categories = CATEGORIES;
  readonly cibles = CIBLES;
  readonly urgences = URGENCES;

  readonly form = this.fb.nonNullable.group({
    titre: [INITIAL_VALUES.titre, [Validators.required, Validators.maxLength(255)]],
    reference: [INITIAL_VALUES.reference, [Validators.required, Validators.maxLength(100)]],
    category: [INITIAL_VALUES.category, Validators.required],
    etudiant_cible: [INITIAL_VALUES.etudiant_cible, [Validators.required, Validators.maxLength(255)]],
    degre_urgence: [INITIAL_VALUES.degre_urgence, Validators.required],
    texte: [INITIAL_VALUES.texte, Validators.required],
  });

  readonly fichier = signal<File | null>(null);
  readonly fichierErreur = signal('');
  readonly dragging = signal(false);
  readonly sending = signal(false);
  readonly submitted = signal(false);
  readonly showPreview = signal(false);
  readonly globalError = signal('');
  readonly success = signal('');
  readonly serverErrors = signal<ErreursServeur>({});

  // ---------- Fichier ----------
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.setFile(input.files?.[0] ?? null);
    input.value = '';
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.setFile(event.dataTransfer?.files?.[0] ?? null);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true); // sans effet si déjà true : un signal ignore les valeurs identiques
  }

  removeFile(): void {
    this.fichier.set(null);
    this.fichierErreur.set('');
  }

  private setFile(file: File | null): void {
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!EXTENSIONS.includes(ext)) {
      this.fichierErreur.set(
        `Format non accepté. Formats autorisés : ${EXTENSIONS.join(', ').toUpperCase()}.`
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      this.fichierErreur.set(`Le fichier dépasse ${MAX_MB} Mo.`);
      return;
    }

    this.fichierErreur.set('');
    this.fichier.set(file);
  }

  formatSize(bytes: number): string {
    return bytes < 1024 * 1024
      ? `${Math.round(bytes / 1024)} Ko`
      : `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }

  // ---------- Validation ----------
  errorOf(name: Champ): string {
    const server = this.serverErrors()[name];
    if (server) return server;

    const control = this.form.controls[name];
    return (control.touched || this.submitted()) && control.invalid
      ? 'Ce champ est obligatoire.'
      : '';
  }

  // ---------- Actions ----------
  submit(): void {
    if (this.sending()) return; // évite le double envoi

    this.submitted.set(true);
    this.globalError.set('');
    this.success.set('');
    this.serverErrors.set({});

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.sending.set(true);

    this.service
      .publier(this.form.getRawValue(), this.fichier())
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: () => {
          this.resetForm();
          this.success.set('Publication diffusée avec succès.');
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        },
        error: (err) => this.handleError(err),
      });
  }

  cancel(): void {
    this.router.navigate(['/admin']);
  }

  private handleError(err: { status: number; error?: { errors?: Record<string, string[]> } }): void {
    if (err.status === 422 && err.error?.errors) {
      const erreurs: ErreursServeur = {};
      for (const [champ, messages] of Object.entries(err.error.errors)) {
        erreurs[champ as Champ | 'piece_jointe'] = messages[0];
      }
      this.serverErrors.set(erreurs);
      this.globalError.set('Certains champs sont invalides. Vérifiez le formulaire.');
    } else if (err.status === 0) {
      this.globalError.set('Impossible de joindre le serveur.');
    } else {
      this.globalError.set('Une erreur est survenue. Réessayez.');
    }
  }

  private resetForm(): void {
    this.form.reset(INITIAL_VALUES);
    this.fichier.set(null);
    this.fichierErreur.set('');
    this.serverErrors.set({});
    this.submitted.set(false);
    this.showPreview.set(false);
  }
}