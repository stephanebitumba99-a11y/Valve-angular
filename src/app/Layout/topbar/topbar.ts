import { Component, inject, output } from '@angular/core';
import { LoginService } from '../../services/login-service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  templateUrl: './topbar.html',
})
export class Topbar {
  private readonly loginService = inject(LoginService);

  menuToggle = output<void>();
  search = output<string>();

  get user() {
    return this.loginService.user;
  }

  get nom(): string {
    const user = this.user;

    if (!user) {
      return 'Administrateur';
    }

    return user.role === 'admin'
      ? user.name
      : `${user.first_name ?? ''} ${user.name}`.trim();
  }

  get initiales(): string {
    const user = this.user;

    if (!user) {
      return 'AD';
    }

    if (user.role === 'admin') {
      return user.name
        .split(' ')
        .map((nom) => nom[0] ?? '')
        .join('')
        .substring(0, 2)
        .toUpperCase();
    }

    return `${user.first_name?.[0] ?? ''}${user.name?.[0] ?? ''}`.toUpperCase();
  }
}