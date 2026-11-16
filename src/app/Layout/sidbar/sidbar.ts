import { Component, inject, input, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { LoginService } from '../../services/login-service';

export interface MenuItem {
  label: string;
  path: string;
  /** true = actif seulement sur l'URL exacte (utile pour /admin) */
  exact: boolean;
  /** Dessin SVG (attribut "d" des <path>) */
  icon: string[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidbar.html',
})
export class Sidebar {
  private readonly loginService = inject(LoginService);
  private readonly router = inject(Router);
  open = input(false);
  closed = output<void>();

  readonly sceau = '#2024-KWT';

readonly menu: MenuItem[] = [
  {
    label: 'Tableau de Bord Administratif',
    path: '/admin',
    exact: true,
    icon: ['M3 3h7v7H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 14h7v7H3z'],
  },
  {
    label: 'Publications',
    path: '/admin/publications',
    exact: false,
    icon: ['M4 4h12v16H4z', 'M16 8h4v12h-4', 'M7 8h6M7 12h6M7 16h4'],
  },
  {
    label: 'Nouvelle Publication',
    path: '/admin/nouvelle-publication',
    exact: false,
    icon: ['M3 5h18v16H3z', 'M3 10h18M8 3v4M16 3v4', 'M12 13v5M9.5 15.5h5'],
  },
];

  /** Lien secondaire (hors layout admin) */
  readonly retour = { label: 'Retour aux Valves Publiques', path: '/' };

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
}