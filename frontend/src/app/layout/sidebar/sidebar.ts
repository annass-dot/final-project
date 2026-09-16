import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface SidebarLink {
  label: string;
  icon: string;
  path: string;
  exact?: boolean;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private auth = inject(AuthService);
  private router = inject(Router);

  isAdmin = this.auth.hasRole('admin');

  brand = this.isAdmin ? 'Admin' : 'SiarHub';

  links: SidebarLink[] = this.isAdmin
    ? [
        { label: 'Dashboard', icon: '📊', path: '/dashboard/admin', exact: true },
        { label: 'Users', icon: '👥', path: '/dashboard/admin/users' },
        { label: 'Listings', icon: '🚗', path: '/dashboard/admin', exact: true },
        { label: 'Reports', icon: '🚩', path: '/dashboard/admin/reports' },
        { label: 'Settings', icon: '⚙️', path: '/dashboard/admin/settings' },
      ]
    : [
        { label: 'Dashboard', icon: '📊', path: '/dashboard', exact: true },
        { label: 'My listings', icon: '📋', path: '/dashboard', exact: true },
        { label: 'Saved cars', icon: '❤️', path: '/dashboard/saved' },
        { label: 'Profile', icon: '👤', path: '/dashboard/profile' },
      ];

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
