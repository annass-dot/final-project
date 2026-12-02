import { Injectable, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse, Paginated } from '../models/api-response.model';
import { AppNotification } from '../models/social.model';
import { AuthService } from './auth.service';
import { SocketService } from './socket.service';
import { ToastService } from './toast.service';

type NotificationPage = Paginated<'notifications', AppNotification> & { unread: number };

/** In-app notification centre: initial load over REST, live updates over WebSocket. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private socket = inject(SocketService);
  private toast = inject(ToastService);
  private readonly apiUrl = `${environment.apiUrl}/notifications`;

  readonly items = signal<AppNotification[]>([]);
  readonly unread = signal(0);

  constructor() {
    effect(() => {
      if (this.auth.isLoggedIn() && this.socket.connected()) this.load();
    });

    this.socket.on<AppNotification>('notification:new').subscribe((n) => {
      this.items.update((list) => [n, ...list].slice(0, 20));
      this.unread.update((c) => c + 1);
      this.toast.show(n.title, 'info');
    });
  }

  load(): void {
    this.http.get<ApiResponse<NotificationPage>>(this.apiUrl, { params: { limit: 20 } }).subscribe({
      next: (res) => {
        this.items.set(res.data.notifications);
        this.unread.set(res.data.unread);
      },
      error: () => {},
    });
  }

  markRead(n: AppNotification): void {
    if (n.read) return;
    this.http.patch(`${this.apiUrl}/${n._id}/read`, {}).subscribe(() => {
      this.items.update((list) => list.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      this.unread.update((c) => Math.max(0, c - 1));
    });
  }

  markAllRead(): void {
    this.http.patch(`${this.apiUrl}/read-all`, {}).subscribe(() => {
      this.items.update((list) => list.map((x) => ({ ...x, read: true })));
      this.unread.set(0);
    });
  }
}
