import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toasts } from './shared/toasts/toasts';
import { NotificationService } from './core/services/notification.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toasts],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // instantiated eagerly so live notifications are received on every page
  private notifications = inject(NotificationService);

  skipToMain(event: Event): void {
    event.preventDefault();
    const main = document.querySelector<HTMLElement>('main');
    main?.setAttribute('tabindex', '-1');
    main?.focus();
  }
}
