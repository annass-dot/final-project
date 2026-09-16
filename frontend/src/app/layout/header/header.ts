import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private auth = inject(AuthService);
  private router = inject(Router);

  currentUser = this.auth.currentUser;
  isLoggedIn = this.auth.isLoggedIn;

  isAdmin() {
    return this.auth.hasRole('admin');
  }

  dashboardLink(): string {
    return this.auth.hasRole('admin') ? '/dashboard/admin' : '/dashboard';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
