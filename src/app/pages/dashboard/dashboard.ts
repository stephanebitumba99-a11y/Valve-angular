import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { finalize } from 'rxjs';
import { DashboardService } from '../../services/dashboard-service';
import { PublicationItem } from '../../services/publication-service';

const MAX_AFFICHEES = 3;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly service = inject(DashboardService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly totalEtudiants = signal(0);
  readonly totalPublications = signal(0);
  readonly recentes = signal<PublicationItem[]>([]);
  readonly tab = signal('Toutes');
  readonly now = signal(new Date());

  readonly tabs = computed(() => ['Toutes', ...new Set(this.recentes().map((p) => p.category))]);

  readonly visibles = computed(() => {
    const t = this.tab();
    const liste = t === 'Toutes' ? this.recentes() : this.recentes().filter((p) => p.category === t);
    return liste.slice(0, MAX_AFFICHEES);
  });

  /** Valeurs formatées : jamais undefined, donc jamais d'erreur dans le template */
  readonly etudiantsLabel = computed(() => (this.totalEtudiants() ?? 0).toLocaleString('fr-FR'));
  readonly publicationsLabel = computed(() => (this.totalPublications() ?? 0).toLocaleString('fr-FR'));

  /** Horodatage mis à jour chaque seconde via le signal `now` */
  readonly horodatage = computed(() =>
    this.now().toLocaleString('fr-FR', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
  );

  ngOnInit(): void {
    if (!this.isBrowser) return;

    const timer = setInterval(() => this.now.set(new Date()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));

    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');

    this.service
      .load()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (d) => {
          this.totalEtudiants.set(d.totalEtudiants ?? 0);
          this.totalPublications.set(d.totalPublications ?? 0);
          this.recentes.set(d.recentes ?? []);
        },
        error: () => this.error.set('Impossible de charger le tableau de bord.'),
      });
  }

  // ---------- Affichage ----------
  formatDate(iso: string | Date): string {
    return new Date(iso).toLocaleString('fr-FR', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  /** Couleur de la barre gauche selon le degré d'urgence */
  barre(p: PublicationItem): string {
    if (/urgent/i.test(p.degre_urgence)) return 'border-l-red-600';
    if (/important/i.test(p.degre_urgence)) return 'border-l-[#8a5a2b]';
    return 'border-l-[#042a4e]';
  }

  badge(p: PublicationItem): string {
    if (/urgent/i.test(p.degre_urgence)) return 'bg-red-100 text-red-700';
    if (/important/i.test(p.degre_urgence)) return 'bg-orange-100 text-orange-800';
    return 'bg-[#042a4e] text-white';
  }

  // ---------- Export CSV ----------
  exporter(): void {
    if (!this.isBrowser || !this.recentes().length) return;

    const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lignes = [
      ['Référence', 'Titre', 'Catégorie', 'Cible', 'Urgence', 'Date'].join(';'),
      ...this.recentes().map((p) =>
        [p.reference, p.titre, p.category, p.etudiant_cible, p.degre_urgence, p.created_at].map(esc).join(';')
      ),
    ];

    const blob = new Blob(['\ufeff' + lignes.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport-publications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}