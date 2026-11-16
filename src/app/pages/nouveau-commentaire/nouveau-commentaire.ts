import { ChangeDetectionStrategy, Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { LoginService } from '../../services/login-service';
import { PublicationItem, PublicationService } from '../../services/publication-service';
import { CommentaireItem, NouveauCommentaireService } from '../../services/nouveau-commentaire-service';

const MAX_LENGTH = 1000;

@Component({
  selector: 'app-nouveau-commentaire',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nouveau-commentaire.html',
})
export class NouveauCommentaire implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly login = inject(LoginService);
  private readonly publicationService = inject(PublicationService);
  private readonly service = inject(NouveauCommentaireService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly maxLength = MAX_LENGTH;
  readonly idPublication = Number(this.route.snapshot.paramMap.get('id'));

  readonly publication = signal<PublicationItem | null>(null);
  readonly commentaires = signal<CommentaireItem[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly lastPage = signal(1);

  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly sending = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly expanded = signal(false);

  // Suppression
  readonly confirmId = signal<number | null>(null);
  readonly deletingId = signal<number | null>(null);
  readonly deleteError = signal('');

  readonly message = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(MAX_LENGTH)],
  });

  /** Seuls les étudiants peuvent commenter (la table commentaires référence etudiants) */
  get canComment(): boolean {
    return this.login.user?.role === 'etudiant';
  }

  get isAdmin(): boolean {
    return this.login.isAdmin;
  }

  ngOnInit(): void {
    if (!this.isBrowser) return;
    if (!this.idPublication) {
      this.router.navigate(['/valves']);
      return;
    }
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');

    this.publicationService.getOne(this.idPublication).subscribe({
      next: (p) => this.publication.set(p),
      error: () => this.error.set('Publication introuvable.'),
    });

    this.service
      .list(this.idPublication, 1)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.appliquer(res.data, res.current_page, res.last_page, res.total, true),
        error: () => this.error.set('Impossible de charger les commentaires.'),
      });
  }

  loadMore(): void {
    if (this.loadingMore() || this.page() >= this.lastPage()) return;
    this.loadingMore.set(true);

    this.service
      .list(this.idPublication, this.page() + 1)
      .pipe(finalize(() => this.loadingMore.set(false)))
      .subscribe({
        next: (res) => this.appliquer(res.data, res.current_page, res.last_page, res.total, false),
        error: () => this.deleteError.set('Impossible de charger la suite.'),
      });
  }

  envoyer(): void {
    if (this.sending()) return;
    this.formError.set('');

    const texte = this.message.value.trim();
    if (!texte) {
      this.message.markAsTouched();
      return;
    }

    this.sending.set(true);
    this.service
      .add(this.idPublication, texte)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: (c) => {
          this.commentaires.update((l) => [c, ...l]);
          this.total.update((t) => t + 1);
          this.message.reset('');
        },
        error: (err) =>
          this.formError.set(
            err.status === 422
              ? (err.error?.errors?.message?.[0] ?? 'Commentaire invalide.')
              : err.status === 403
                ? 'Seuls les étudiants peuvent commenter.'
                : "Impossible d'envoyer le commentaire."
          ),
      });
  }

  // ---------- Suppression ----------
  demanderSuppression(c: CommentaireItem): void {
    this.deleteError.set('');
    this.confirmId.set(c.id);
  }

  annulerSuppression(): void {
    this.confirmId.set(null);
  }

  supprimer(c: CommentaireItem): void {
    if (this.deletingId()) return;
    this.deletingId.set(c.id);

    this.service
      .remove(c.id)
      .pipe(
        finalize(() => {
          this.deletingId.set(null);
          this.confirmId.set(null);
        })
      )
      .subscribe({
        next: () => {
          this.commentaires.update((l) => l.filter((x) => x.id !== c.id));
          this.total.update((t) => Math.max(0, t - 1));
        },
        error: (err) =>
          this.deleteError.set(
            err.status === 403
              ? "Vous n'avez pas le droit de supprimer ce commentaire."
              : err.status === 404
                ? 'Commentaire introuvable (déjà supprimé ?).'
                : err.status === 401
                  ? 'Session expirée. Reconnectez-vous.'
                  : 'Suppression impossible.'
          ),
      });
  }

  peutSupprimer(c: CommentaireItem): boolean {
    return this.isAdmin || (this.canComment && c.id_etudiant === this.login.user?.id);
  }

  // ---------- Affichage ----------
  nomAuteur(c: CommentaireItem): string {
    return c.etudiant ? `${c.etudiant.first_name} ${c.etudiant.name}` : 'Étudiant';
  }

  initiales(c: CommentaireItem): string {
    const e = c.etudiant;
    return e ? `${e.first_name?.[0] ?? ''}${e.name?.[0] ?? ''}`.toUpperCase() : 'ÉT';
  }

  timeAgo(iso: string): string {
    const date = new Date(iso);
    const min = Math.floor((Date.now() - date.getTime()) / 60000);
    if (min < 1) return "À l'instant";
    if (min < 60) return `Il y a ${min} min`;
    if (min < 1440) return `Il y a ${Math.floor(min / 60)} h`;
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  private appliquer(data: CommentaireItem[], page: number, last: number, total: number, remplacer: boolean): void {
    this.commentaires.update((l) => (remplacer ? data : [...l, ...data]));
    this.page.set(page);
    this.lastPage.set(last);
    this.total.set(total);
  }
}