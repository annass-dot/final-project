import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

const user = { _id: 'u1', firstName: 'A', lastName: 'B', email: 'a@b.com', role: 'user' as const };

describe('authInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => ctrl.verify());

  const signIn = (token: string) => {
    auth.signin('a@b.com', 'x').subscribe();
    ctrl.expectOne(`${environment.apiUrl}/auth/signin`).flush({ status: 'success', message: '', data: { accessToken: token, user } });
  };

  it('adds the bearer token to API requests but not to third-party URLs', () => {
    signIn('abc');
    http.get(`${environment.apiUrl}/users/me`).subscribe();
    http.get('https://example.com/data').subscribe();

    expect(ctrl.expectOne(`${environment.apiUrl}/users/me`).request.headers.get('Authorization')).toBe('Bearer abc');
    expect(ctrl.expectOne('https://example.com/data').request.headers.has('Authorization')).toBe(false);
  });

  it('refreshes an expired token once and retries the original request', () => {
    signIn('old');
    let body: unknown;
    http.get(`${environment.apiUrl}/users/me`).subscribe((b) => (body = b));

    ctrl.expectOne(`${environment.apiUrl}/users/me`).flush({}, { status: 401, statusText: 'Unauthorized' });
    ctrl.expectOne(`${environment.apiUrl}/auth/refresh`).flush({ status: 'success', message: '', data: { accessToken: 'new', user } });

    const retry = ctrl.expectOne(`${environment.apiUrl}/users/me`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
    retry.flush({ ok: true });
    expect(body).toEqual({ ok: true });
  });
});
