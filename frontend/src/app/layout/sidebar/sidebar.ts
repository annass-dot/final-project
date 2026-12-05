import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationBell } from '../../shared/notification-bell/notification-bell';

interface SidebarLink {
  label: string;
  icon: string;
  path: string;
  exact?: boolean;
}

const USER_LINKS: SidebarLink[] = [
  { label: 'My listings', icon: '📋', path: '/dashboard', exact: true },
  { label: 'Messages', icon: '💬', path: '/dashboard/messages' },
  { label: 'Saved cars', icon: '❤️', path: '/dashboard/saved' },
  { label: 'Profile', icon: '👤', path: '/dashboard/profile' },
];

const MODERATOR_LINKS: SidebarLink[] = [
  { label: 'Overview', icon: '📊', path: '/dashboard/admin', exact: true },
  { label: 'Listings', icon: '🚗', path: '/dashboard/admin/listings' },
  { label: 'Reports', icon: '🚩', path: '/dashboard/admin/reports' },
  { label: 'Messages', icon: '💬', path: '/dashboard/messages' },
  { label: 'Settings', icon: '⚙️', path: '/dashboard/admin/settings' },
];

const ADMIN_EXTRA: SidebarLink[] = [
  { label: 'Users', icon: '👥', path: '/dashboard/admin/users' },
  { label: 'Audit log', icon: '🧾', path: '/dashboard/admin/audit' },
];

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, NotificationBell],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private auth = inject(AuthService);
  private router = inject(Router);

  role = computed(() => this.auth.currentUser()?.role ?? 'user');

  brand = computed(() => ({ admin: 'Admin', moderator: 'Moderation', user: 'SiarHub' })[this.role()]);

  links = computed<SidebarLink[]>(() => {
    if (this.role() === 'admin') return [...MODERATOR_LINKS.slice(0, 3), ...ADMIN_EXTRA, ...MODERATOR_LINKS.slice(3)];
    if (this.role() === 'moderator') return MODERATOR_LINKS;
    return USER_LINKS;
  });

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
