import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { LoginService } from '../../services/login-service';
import { PublicationItem, PublicationService } from '../../services/publication-service';

const READ_KEY = 'publications_lues';

@Component({
  selector: 'app-publication',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './publication.html',
})
export class Publication implements OnInit {
  private readonly service = inject(PublicationService);
  private readonly loginService = inject(LoginService);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  publications = signal<PublicationItem[]>([]);
  loading = signal(true);
  loadingMore = signal(false);
  error = signal('');
  page = signal(1);
  lastPage = signal(1);

  search = signal('');
  expanded = signal<Set<number>>(new Set());
  read = signal<Set<number>>(new Set());

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.publications().filter(
      (p) =>
        !q ||
        [p.titre, p.texte, p.reference, p.category, p.etudiant_cible]
          .join(' ')
          .toLowerCase()
          .includes(q)
    );
  });

  // La plus récente (Laravel renvoie déjà les publications triées par date décroissante)
  latest = computed(() => this.publications()[0] ?? null);

  showBanner = computed(() => !!this.latest() && !this.search().trim());

  list = computed(() =>
    this.showBanner()
      ? this.filtered().filter((p) => p.id !== this.latest()!.id)
      : this.filtered()
  );

  hasMore = computed(() => this.page() < this.lastPage());

  /** Publications chargées que l'étudiant n'a pas encore consultées */
  unreadCount = computed(
    () => this.publications().filter((p) => !this.read().has(p.id)).length
  );

  ngOnInit(): void {
    if (!this.isBrowser) return;

    if (!this.loginService.isLoggedIn) {
      this.router.navigate(['/']);
      return;
    }

    this.read.set(this.loadRead());
    this.load(1);
  }

  load(page: number): void {
    const first = page === 1;
    first ? this.loading.set(true) : this.loadingMore.set(true);
    this.error.set('');

    this.service.getAll(page).subscribe({
      next: (res) => {
        this.publications.update((old) => (first ? res.data : [...old, ...res.data]));
        this.page.set(res.current_page);
        this.lastPage.set(res.last_page);
        this.loading.set(false);
        this.loadingMore.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les publications.');
        this.loading.set(false);
        this.loadingMore.set(false);
      },
    });
  }

  loadMore(): void {
    if (this.hasMore() && !this.loadingMore()) this.load(this.page() + 1);
  }

  // ---------- Interactions ----------
  toggle(p: PublicationItem): void {
    this.expanded.update((s) => {
      const next = new Set(s);
      next.has(p.id) ? next.delete(p.id) : next.add(p.id);
      return next;
    });
    this.markRead(p.id);
  }

  markRead(id: number): void {
    if (this.read().has(id)) return;
    this.read.update((s) => new Set(s).add(id));
    if (this.isBrowser) {
      localStorage.setItem(READ_KEY, JSON.stringify([...this.read()]));
    }
  }

  logout(): void {
    const go = () => this.router.navigate(['/']);
    this.loginService.logout().subscribe({
      next: go,
      error: () => {
        this.loginService.clear();
        go();
      },
    });
  }

  // ---------- Helpers d'affichage ----------
  isUrgent(p: PublicationItem): boolean {
    return /urgent|haute/i.test(p.degre_urgence);
  }

  isNew(p: PublicationItem): boolean {
    return Date.now() - new Date(p.created_at).getTime() < 24 * 3600 * 1000;
  }

  fileUrl(path: string): string {
    return this.service.fileUrl(path);
  }

  fileName(path: string): string {
    return this.service.fileName(path);
  }

  timeAgo(iso: string): string {
    const date = new Date(iso);
    const now = new Date();
    const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);

    if (minutes < 1) return "À l'instant";
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (date.toDateString() === now.toDateString()) return `Il y a ${Math.floor(minutes / 60)}h`;

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return 'Hier';

    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long' });
  }

  todayAt(iso: string): string {
    const date = new Date(iso);
    const hour = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return date.toDateString() === new Date().toDateString()
      ? `Aujourd'hui à ${hour}`
      : this.timeAgo(iso);
  }

  private loadRead(): Set<number> {
    if (!this.isBrowser) return new Set();
    try {
      return new Set(JSON.parse(localStorage.getItem(READ_KEY) ?? '[]'));
    } catch {
      return new Set();
    }
  }
}