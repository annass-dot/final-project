import { Injectable, effect, inject, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

/**
 * Single shared Socket.IO connection, opened while the user is signed in.
 * The access token is sent in the handshake; on reconnect the latest token is used.
 */
@Injectable({ providedIn: 'root' })
export class SocketService {
  private auth = inject(AuthService);
  private socket: Socket | null = null;
  private listeners = new Map<string, Set<(payload: unknown) => void>>();
  readonly connected = signal(false);

  constructor() {
    effect(() => {
      if (this.auth.isLoggedIn()) this.connect();
      else this.disconnect();
    });
  }

  private connect(): void {
    if (this.socket || typeof window === 'undefined') return;
    this.socket = io(environment.socketUrl, {
      auth: (cb) => cb({ token: this.auth.getToken() }),
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 10000,
    });
    this.socket.onAny((event: string, payload: unknown) => this.listeners.get(event)?.forEach((fn) => fn(payload)));
    this.socket.on('connect', () => this.connected.set(true));
    this.socket.on('disconnect', () => this.connected.set(false));
    this.socket.on('connect_error', () => {
      // access token may have expired: refresh it, socket.io retries automatically
      this.auth.refresh().subscribe({ error: () => {} });
    });
  }

  private disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.connected.set(false);
  }

  /** Listeners survive (re)connections because events are dispatched from one onAny hook. */
  on<T>(event: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      const handler = (payload: unknown) => subscriber.next(payload as T);
      if (!this.listeners.has(event)) this.listeners.set(event, new Set());
      this.listeners.get(event)!.add(handler);
      return () => this.listeners.get(event)?.delete(handler);
    });
  }

  emit(event: string, payload?: unknown, ack?: (res: unknown) => void): void {
    this.socket?.emit(event, payload, ack);
  }
}
