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
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'cars',
        loadComponent: () =>
          import('./features/cars/browse-cars/browse-cars').then((m) => m.BrowseCars),
      },
      {
        path: 'cars/:id',
        loadComponent: () =>
          import('./features/cars/car-details/car-details').then((m) => m.CarDetails),
      },
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register').then((m) => m.Register),
      },
      {
        path: 'sell',
        loadComponent: () => import('./features/cars/car-form/car-form').then((m) => m.CarForm),
        canActivate: [authGuard],
      },
      {
        path: 'cars/:id/edit',
        loadComponent: () => import('./features/cars/car-form/car-form').then((m) => m.CarForm),
        canActivate: [authGuard],
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
        canActivate: [authGuard],
      },
      {
        path: 'saved',
        loadComponent: () =>
          import('./features/saved-cars/saved-cars').then((m) => m.SavedCars),
        canActivate: [authGuard],
      },
    ],
  },
  {
    path: 'dashboard',
    component: DashboardLayout,
    canActivate: [roleGuard('user', 'admin')],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/dashboard/user-dashboard/user-dashboard').then(
            (m) => m.UserDashboard
          ),
      },
      {
        path: 'saved',
        loadComponent: () =>
          import('./features/saved-cars/saved-cars').then((m) => m.SavedCars),
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
    ],
  },
  {
    path: 'dashboard/admin',
    component: DashboardLayout,
    canActivate: [roleGuard('admin')],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/dashboard/admin-dashboard/admin-dashboard').then(
            (m) => m.AdminDashboard
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/dashboard/admin-users/admin-users').then((m) => m.AdminUsers),
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/dashboard/admin-reports/admin-reports').then(
            (m) => m.AdminReports
          ),
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./shared/not-found/not-found').then((m) => m.NotFound),
  },
];
