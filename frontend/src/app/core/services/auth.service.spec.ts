import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

const user = { _id: 'u1', firstName: 'Sara', lastName: 'Ali', email: 's@test.com', role: 'user' as const };

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('keeps the access token in memory only, never in localStorage', () => {
    service.signin('s@test.com', 'Password123').subscribe();
    const req = http.expectOne(`${environment.apiUrl}/auth/signin`);
    expect(req.request.withCredentials).toBe(true);
    req.flush({ status: 'success', message: '', data: { accessToken: 'jwt-123', user } });

    expect(service.getToken()).toBe('jwt-123');
    expect(service.isLoggedIn()).toBe(true);
    expect(JSON.stringify(localStorage)).not.toContain('jwt-123');
  });

  it('shares one refresh request between concurrent callers', () => {
    let a = '';
    let b = '';
    service.refresh().subscribe((t) => (a = t));
    service.refresh().subscribe((t) => (b = t));

    const reqs = http.match(`${environment.apiUrl}/auth/refresh`);
    expect(reqs.length).toBe(1);
    reqs[0].flush({ status: 'success', message: '', data: { accessToken: 'new-token', user } });

    expect(a).toBe('new-token');
    expect(b).toBe('new-token');
  });

  it('clears the session when refresh fails', () => {
    service.updateStoredUser(user);
    service.refresh().subscribe({ error: () => {} });
    http.expectOne(`${environment.apiUrl}/auth/refresh`).flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });
    expect(service.isLoggedIn()).toBe(false);
  });

  it('routes each role to its home and recognises staff', () => {
    expect(service.homeFor('admin')).toBe('/dashboard/admin');
    expect(service.homeFor('moderator')).toBe('/dashboard/admin');
    expect(service.homeFor('user')).toBe('/dashboard');

    service.updateStoredUser({ ...user, role: 'moderator' });
    expect(service.isStaff()).toBe(true);
    expect(service.hasRole('admin')).toBe(false);
  });
});
