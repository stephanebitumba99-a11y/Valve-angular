import {
  ChangeDetectionStrategy, Component, DestroyRef, OnInit, PLATFORM_ID, computed, inject, signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, EMPTY, switchMap, tap } from 'rxjs';
import { PublicationAdmService } from '../../services/publication-adm-service';
import { PublicationItem } from '../../services/publication-service';

// Mêmes catégories que le formulaire « Nouvelle publication »
const CATEGORIES = [
  'Communiqué officiel du Rectorat',
  "Horaires d'Examens",
  'Délibérations',
  'Finances',
  'Avis académique',
  'Administration',
];

const URGENCES = ['Standard', 'Important', 'Urgent'];

@Component({
  selector: 'app-publication-adm',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './publication-adm.html',
})
export class PublicationAdm implements OnInit {
  private readonly service = inject(PublicationAdmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly categories = CATEGORIES;
  readonly urgences = URGENCES;
  readonly perPageOptions = [10, 20, 50];

  // Filtres
  readonly search = signal('');
  readonly category = signal('');
  readonly urgence = signal('');
  readonly perPage = signal(10);

  // Pagination (venue de Laravel)
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly total = signal(0);
  readonly from = signal(0);
  readonly to = signal(0);

  // Données
  readonly publications = signal<PublicationItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  /** Numéros de pages affichés : 1 2 3 … 15 */
  readonly pages = computed<(number | '…')[]>(() => {
    const last = this.lastPage();
    const cur = this.page();
    if (last <= 6) return Array.from({ length: last }, (_, i) => i + 1);

    const nums = [...new Set([1, last, cur - 1, cur, cur + 1])]
      .filter((n) => n >= 1 && n <= last)
      .sort((a, b) => a - b);

    const out: (number | '…')[] = [];
    let prev = 0;
    for (const n of nums) {
      if (n - prev > 1) out.push('…');
      out.push(n);
      prev = n;
    }
    return out;
  });

  private readonly reload$ = new Subject<void>();
  private searchTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // switchMap : si une requête est en cours, elle est annulée par la suivante
    this.reload$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set('');
        }),
        switchMap(() =>
          this.service
            .list({
              page: this.page(),
              perPage: this.perPage(),
              search: this.search(),
              category: this.category(),
              urgence: this.urgence(),
            })
            .pipe(
              catchError(() => {
                this.error.set('Impossible de charger les publications.');
                this.loading.set(false);
                return EMPTY;
              })
            )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        this.publications.set(res.data);
        this.page.set(res.current_page);
        this.lastPage.set(res.last_page);
        this.total.set(res.total);
        this.from.set(res.from ?? 0);
        this.to.set(res.to ?? 0);
        this.loading.set(false);
      });

    this.destroyRef.onDestroy(() => clearTimeout(this.searchTimer));
  }

  ngOnInit(): void {
    if (this.isBrowser) this.reload$.next();
  }

  // ---------- Actions ----------
  goTo(page: number): void {
    if (page < 1 || page > this.lastPage() || page === this.page()) return;
    this.page.set(page);
    this.reload$.next();
    if (this.isBrowser) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.resetAndLoad(), 350); // attend la fin de la frappe
  }

  onCategory(value: string): void {
    this.category.set(value);
    this.resetAndLoad();
  }

  onUrgence(value: string): void {
    this.urgence.set(value);
    this.resetAndLoad();
  }

  onPerPage(value: string): void {
    this.perPage.set(Number(value));
    this.resetAndLoad();
  }

  retry(): void {
    this.reload$.next();
  }

  private resetAndLoad(): void {
    this.page.set(1);
    this.reload$.next();
  }

  // ---------- Affichage ----------
  urgenceClass(p: PublicationItem): string {
    if (/urgent/i.test(p.degre_urgence)) return 'text-red-600';
    if (/important/i.test(p.degre_urgence)) return 'text-[#8a5a2b]';
    return 'text-neutral-500';
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  }
}