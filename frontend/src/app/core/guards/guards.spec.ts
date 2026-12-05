import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user.model';

const route = {} as ActivatedRouteSnapshot;
const state = { url: '/dashboard/admin' } as RouterStateSnapshot;

describe('Route guards', () => {
  let auth: AuthService;
  let router: Router;

  const loginAs = (role: UserRole) =>
    auth.updateStoredUser({ _id: '1', firstName: 'A', lastName: 'B', email: 'a@b.com', role });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  it('authGuard redirects anonymous visitors to /login with a return url', () => {
    const result = TestBed.runInInjectionContext(() => authGuard(route, state)) as UrlTree;
    expect(router.serializeUrl(result)).toBe('/login?redirectTo=%2Fdashboard%2Fadmin');
  });

  it('authGuard lets signed-in users through', () => {
    loginAs('user');
    expect(TestBed.runInInjectionContext(() => authGuard(route, state))).toBe(true);
  });

  it('roleGuard blocks a regular user from the staff area', () => {
    loginAs('user');
    const result = TestBed.runInInjectionContext(() => roleGuard('moderator', 'admin')(route, state)) as UrlTree;
    expect(router.serializeUrl(result)).toBe('/');
  });

  it('roleGuard allows moderators into the staff area but not admin-only pages', () => {
    loginAs('moderator');
    expect(TestBed.runInInjectionContext(() => roleGuard('moderator', 'admin')(route, state))).toBe(true);
    expect(TestBed.runInInjectionContext(() => roleGuard('admin')(route, state))).not.toBe(true);
  });
});
