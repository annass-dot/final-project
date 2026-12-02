import { Routes } from '@angular/router';
import { PublicLayout } from './layout/public-layout/public-layout';
import { DashboardLayout } from './layout/dashboard-layout/dashboard-layout';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      {
        path: '',
        title: 'SiarHub - Buy & sell cars in Egypt',
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'cars',
        title: 'Browse cars | SiarHub',
        loadComponent: () => import('./features/cars/browse-cars/browse-cars').then((m) => m.BrowseCars),
      },
      {
        path: 'cars/:id',
        title: 'Car details | SiarHub',
        loadComponent: () => import('./features/cars/car-details/car-details').then((m) => m.CarDetails),
      },
      {
        path: 'login',
        title: 'Login | SiarHub',
        loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'register',
        title: 'Create account | SiarHub',
        loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
      },
      {
        path: 'sell',
        title: 'Sell your car | SiarHub',
        loadComponent: () => import('./features/cars/car-form/car-form').then((m) => m.CarForm),
        canActivate: [authGuard],
      },
      {
        path: 'cars/:id/edit',
        title: 'Edit listing | SiarHub',
        loadComponent: () => import('./features/cars/car-form/car-form').then((m) => m.CarForm),
        canActivate: [authGuard],
      },
      {
        path: 'profile',
        title: 'Profile | SiarHub',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
        canActivate: [authGuard],
      },
      {
        path: 'saved',
        title: 'Saved cars | SiarHub',
        loadComponent: () => import('./features/saved-cars/saved-cars').then((m) => m.SavedCars),
        canActivate: [authGuard],
      },
    ],
  },
  {
    // every signed-in role: personal dashboard, messages, saved cars, profile
    path: 'dashboard',
    component: DashboardLayout,
    canActivate: [roleGuard('user', 'moderator', 'admin')],
    children: [
      {
        path: '',
        title: 'My dashboard | SiarHub',
        loadComponent: () =>
          import('./features/dashboard/user-dashboard/user-dashboard').then((m) => m.UserDashboard),
      },
      {
        path: 'messages',
        title: 'Messages | SiarHub',
        loadComponent: () => import('./features/messages/messages').then((m) => m.Messages),
      },
      {
        path: 'messages/:conversationId',
        title: 'Messages | SiarHub',
        loadComponent: () => import('./features/messages/messages').then((m) => m.Messages),
      },
      {
        path: 'saved',
        title: 'Saved cars | SiarHub',
        loadComponent: () => import('./features/saved-cars/saved-cars').then((m) => m.SavedCars),
      },
      {
        path: 'profile',
        title: 'Profile | SiarHub',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
    ],
  },
  {
    // staff area: moderators and admins
    path: 'dashboard/admin',
    component: DashboardLayout,
    canActivate: [roleGuard('moderator', 'admin')],
    children: [
      {
        path: '',
        title: 'Overview | SiarHub Admin',
        loadComponent: () =>
          import('./features/dashboard/admin-dashboard/admin-dashboard').then((m) => m.AdminDashboard),
      },
      {
        path: 'listings',
        title: 'Listings moderation | SiarHub Admin',
        loadComponent: () =>
          import('./features/dashboard/admin-listings/admin-listings').then((m) => m.AdminListings),
      },
      {
        path: 'reports',
        title: 'Reports | SiarHub Admin',
        loadComponent: () =>
          import('./features/dashboard/admin-reports/admin-reports').then((m) => m.AdminReports),
      },
      {
        path: 'users',
        title: 'Users | SiarHub Admin',
        canActivate: [roleGuard('admin')],
        loadComponent: () => import('./features/dashboard/admin-users/admin-users').then((m) => m.AdminUsers),
      },
      {
        path: 'audit',
        title: 'Audit log | SiarHub Admin',
        canActivate: [roleGuard('admin')],
        loadComponent: () => import('./features/dashboard/audit-log/audit-log').then((m) => m.AuditLog),
      },
      {
        path: 'settings',
        title: 'Settings | SiarHub Admin',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
    ],
  },
  {
    path: '**',
    title: 'Page not found | SiarHub',
    loadComponent: () => import('./shared/not-found/not-found').then((m) => m.NotFound),
  },
];
