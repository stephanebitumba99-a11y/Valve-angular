import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from './sidbar/sidbar';
import { Topbar } from './topbar/topbar';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, Sidebar, Topbar],
  template: `
    <app-sidebar [open]="menuOpen()" (closed)="menuOpen.set(false)" />

    <div class="min-h-dvh bg-[#f6f7f9] lg:pl-72">
      <app-topbar (menuToggle)="menuOpen.set(true)" />
      <main class="p-4 sm:p-6 lg:p-8">
        <router-outlet />
      </main>
    </div>
  `,
})
export class AdminLayout {
  menuOpen = signal(false);
}