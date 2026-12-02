import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, finalize, firstValueFrom, map, of, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { AuthPayload, STAFF_ROLES, User, UserRole } from '../models/user.model';

const USER_KEY = 'siarhub_user';

/**
 * Session management.
 *  - The short-lived access token (15 min JWT) is kept ONLY in memory, so it cannot
 *    be stolen from storage by injected scripts.
 *  - The refresh token lives in an HTTP-only cookie set by the API; `refresh()`
 *    exchanges it for a new access token (the API rotates it on every use).
 *  - Only the non-sensitive public profile is cached in localStorage for fast UI boot.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private readonly accessToken = signal<string | null>(null);
  private readonly currentUserSignal = signal<User | null>(this.readStoredUser());
  private refreshInFlight$: Observable<string> | null = null;

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isLoggedIn = computed(() => !!this.currentUserSignal());
  readonly isStaff = computed(() => STAFF_ROLES.includes(this.currentUserSignal()?.role as UserRole));

  private readStoredUser(): User | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  /** Runs once at app start-up: restores the session from the refresh cookie. */
  init(): Promise<unknown> {
    if (!this.currentUserSignal()) return Promise.resolve();
    return firstValueFrom(this.refresh().pipe(catchError(() => of(null))));
  }

  getToken(): string | null {
    return this.accessToken();
  }

  signup(formData: FormData): Observable<ApiResponse<AuthPayload>> {
    return this.http
      .post<ApiResponse<AuthPayload>>(`${this.apiUrl}/signup`, formData, { withCredentials: true })
      .pipe(tap((res) => this.persistSession(res.data)));
  }

  signin(email: string, password: string): Observable<ApiResponse<AuthPayload>> {
    return this.http
      .post<ApiResponse<AuthPayload>>(`${this.apiUrl}/signin`, { email, password }, { withCredentials: true })
      .pipe(tap((res) => this.persistSession(res.data)));
  }

  /**
   * Exchanges the refresh cookie for a new access token. Concurrent callers share
   * one request, which matters because the server rejects a re-used refresh token.
   */
  refresh(): Observable<string> {
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.http
        .post<ApiResponse<AuthPayload>>(`${this.apiUrl}/refresh`, {}, { withCredentials: true })
        .pipe(
          tap((res) => this.persistSession(res.data)),
          map((res) => res.data.accessToken),
          catchError((err) => {
            this.clearSession();
            return throwError(() => err);
          }),
          finalize(() => (this.refreshInFlight$ = null)),
          shareReplay(1)
        );
    }
    return this.refreshInFlight$;
  }

  logout(): void {
    this.http.post(`${this.apiUrl}/logout`, {}, { withCredentials: true }).subscribe({ error: () => {} });
    this.clearSession();
  }

  clearSession(): void {
    localStorage.removeItem(USER_KEY);
    this.accessToken.set(null);
    this.currentUserSignal.set(null);
  }

  updateStoredUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.currentUserSignal.set(user);
  }

  hasRole(...roles: UserRole[]): boolean {
    const user = this.currentUserSignal();
    return !!user && roles.includes(user.role);
  }

  /** Where each role lands after signing in. */
  homeFor(role: UserRole | undefined): string {
    return role === 'admin' || role === 'moderator' ? '/dashboard/admin' : '/dashboard';
  }

  private persistSession(payload: AuthPayload): void {
    this.accessToken.set(payload.accessToken);
    this.updateStoredUser(payload.user);
  }
}
