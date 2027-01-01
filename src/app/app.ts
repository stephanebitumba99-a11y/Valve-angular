import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  readonly installEvent = signal<any>(null);

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.installEvent.set(e);
      });
    }
  }

  installer(): void {
    this.installEvent()?.prompt();
    this.installEvent.set(null);
  }
}