import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { NotificationBell } from '../../shared/notification-bell/notification-bell';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, NotificationBell],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private auth = inject(AuthService);
  private router = inject(Router);

  currentUser = this.auth.currentUser;
  isLoggedIn = this.auth.isLoggedIn;
  isStaff = this.auth.isStaff;
  menuOpen = signal(false);

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.menuOpen.set(false));
  }

  dashboardLink(): string {
    return this.auth.homeFor(this.currentUser()?.role);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
