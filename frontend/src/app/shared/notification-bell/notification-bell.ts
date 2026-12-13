import { Component, ElementRef, HostListener, inject, input, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotification } from '../../core/models/social.model';

@Component({
  selector: 'app-notification-bell',
  imports: [DatePipe],
  template: `
    <div class="bell-wrap">
      <button
        #trigger
        type="button"
        class="bell"
        [class.dark]="variant() === 'dark'"
        [class.active]="open()"
        (click)="toggle()"
        [attr.aria-expanded]="open()"
        aria-haspopup="true"
        [attr.aria-label]="'Notifications, ' + notifications.unread() + ' unread'"
      >
        <svg class="bell-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-1.7 1.7A1 1 0 0 0 4 19.4h16a1 1 0 0 0 .7-1.7Z"
          />
        </svg>
        @if (notifications.unread() > 0) {
          <span class="count" aria-hidden="true">{{ notifications.unread() > 9 ? '9+' : notifications.unread() }}</span>
        }
      </button>

      @if (open()) {
        <div
          class="panel"
          [class.up]="placement().up"
          [style.top.px]="placement().top"
          [style.bottom.px]="placement().bottom"
          [style.left.px]="placement().left"
          [style.--arrow-x.px]="placement().arrowX"
          role="dialog"
          aria-label="Notifications"
        >
          <div class="panel-head">
            <div>
              <strong>Notifications</strong>
              <span class="sub">
                {{ notifications.unread() > 0 ? notifications.unread() + ' unread' : 'All caught up' }}
              </span>
            </div>
            @if (notifications.unread() > 0) {
              <button type="button" class="link-btn" (click)="notifications.markAllRead()">Mark all read</button>
            }
          </div>
          <ul>
            @for (n of notifications.items(); track n._id) {
              <li>
                <button type="button" class="item" [class.unread]="!n.read" (click)="go(n)">
                  <span class="ico" [attr.data-type]="n.type" aria-hidden="true">{{ icon(n.type) }}</span>
                  <span class="text">
                    <span class="title">{{ n.title }}</span>
                    @if (n.body) {
                      <span class="body">{{ n.body }}</span>
                    }
                    <span class="time">{{ n.createdAt | date: 'MMM d, h:mm a' }}</span>
                  </span>
                  @if (!n.read) {
                    <span class="dot" aria-label="unread"></span>
                  }
                </button>
              </li>
            } @empty {
              <li class="empty">
                <span class="empty-ico" aria-hidden="true">🔕</span>
                You're all caught up.
              </li>
            }
          </ul>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .bell-wrap {
        position: relative;
      }
      .bell {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        background: rgba(255, 255, 255, 0.14);
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.25);
        cursor: pointer;
        border-radius: 999px;
        transition: background 0.15s ease, transform 0.15s ease;
      }
      .bell:hover,
      .bell.active {
        background: rgba(255, 255, 255, 0.26);
      }
      .bell:active {
        transform: scale(0.95);
      }
      .bell:focus-visible {
        outline: 3px solid #ffd54f;
        outline-offset: 2px;
      }
      .count {
        position: absolute;
        top: -3px;
        right: -3px;
        min-width: 18px;
        height: 18px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: #fff;
        color: #a5281d;
        border-radius: 999px;
        font-size: 0.68rem;
        font-weight: 800;
        padding: 0 4px;
        box-shadow: 0 0 0 2px #a5281d;
      }
      .bell.dark .count {
        background: #e0483a;
        color: #fff;
        box-shadow: 0 0 0 2px var(--navy, #14213d);
      }

      .panel {
        position: fixed;
        width: 360px;
        max-width: calc(100vw - 16px);
        background: #fff;
        color: var(--text);
        border: 1px solid rgba(0, 0, 0, 0.08);
        border-radius: 14px;
        box-shadow: 0 18px 48px rgba(15, 23, 42, 0.22), 0 2px 6px rgba(15, 23, 42, 0.08);
        z-index: 2000;
        overflow: visible;
        transform-origin: var(--arrow-x, 50%) top;
        animation: drop-in 0.18s ease-out;
      }
      .panel.up {
        transform-origin: var(--arrow-x, 50%) bottom;
        animation-name: rise-in;
      }
      .panel::before {
        content: '';
        position: absolute;
        top: -7px;
        left: calc(var(--arrow-x, 24px) - 7px);
        width: 14px;
        height: 14px;
        background: #fff;
        border-left: 1px solid rgba(0, 0, 0, 0.08);
        border-top: 1px solid rgba(0, 0, 0, 0.08);
        transform: rotate(45deg);
      }
      .panel.up::before {
        top: auto;
        bottom: -7px;
        transform: rotate(225deg);
      }
      @keyframes drop-in {
        from {
          opacity: 0;
          transform: translateY(-6px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }
      @keyframes rise-in {
        from {
          opacity: 0;
          transform: translateY(6px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .panel {
          animation: none;
        }
      }
      .panel-head {
        position: relative;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        padding: 0.9rem 1rem 0.8rem;
        border-bottom: 1px solid var(--border);
        background: #fff;
        border-radius: 14px 14px 0 0;
      }
      .panel-head strong {
        display: block;
        font-size: 1rem;
      }
      .sub {
        font-size: 0.78rem;
        color: var(--text-muted);
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0.35rem;
        max-height: min(420px, 60vh);
        overflow-y: auto;
        overscroll-behavior: contain;
      }
      .item {
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        width: 100%;
        text-align: left;
        padding: 0.7rem 0.75rem;
        background: none;
        border: none;
        border-radius: 10px;
        cursor: pointer;
        font: inherit;
        color: inherit;
        transition: background 0.12s ease;
      }
      .item:hover,
      .item:focus-visible {
        background: #f4f5f8;
        outline: none;
      }
      .item.unread {
        background: #fff6f5;
      }
      .item.unread:hover {
        background: #ffeceb;
      }
      .ico {
        flex-shrink: 0;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1rem;
        background: #eef1f6;
      }
      .ico[data-type='listing-approved'] {
        background: #e7f6ec;
      }
      .ico[data-type='listing-rejected'] {
        background: #fde8e6;
      }
      .ico[data-type='new-message'] {
        background: #e8f0fe;
      }
      .ico[data-type='new-review'] {
        background: #fff6db;
      }
      .text {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
        min-width: 0;
        flex: 1;
      }
      .title {
        font-weight: 600;
        font-size: 0.9rem;
      }
      .body {
        font-size: 0.82rem;
        color: var(--text-muted);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .time {
        font-size: 0.74rem;
        color: var(--text-muted);
      }
      .dot {
        flex-shrink: 0;
        width: 8px;
        height: 8px;
        margin-top: 0.4rem;
        border-radius: 50%;
        background: var(--primary, #c0392b);
      }
      .empty {
        padding: 2rem 1rem;
        color: var(--text-muted);
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.4rem;
      }
      .empty-ico {
        font-size: 1.6rem;
      }
      .link-btn {
        background: none;
        border: none;
        color: var(--primary-dark);
        cursor: pointer;
        font-weight: 600;
        font-size: 0.82rem;
        padding: 0.35rem 0.5rem;
        border-radius: 6px;
        white-space: nowrap;
      }
      .link-btn:hover {
        background: #fdf0ef;
      }
    `,
  ],
})
export class NotificationBell {
  notifications = inject(NotificationService);
  private router = inject(Router);
  private host = inject(ElementRef);

  variant = input<'light' | 'dark'>('light');
  open = signal(false);
  placement = signal<{ top: number | null; bottom: number | null; left: number; arrowX: number; up: boolean }>({
    top: 0,
    bottom: null,
    left: 0,
    arrowX: 24,
    up: false,
  });
  private trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');

  private static readonly ICONS: Record<string, string> = {
    'listing-approved': '✅',
    'listing-rejected': '⛔',
    'listing-sold': '🏷️',
    'new-message': '💬',
    'new-review': '⭐',
    'report-resolved': '🛡️',
    'listing-reminder': '⏰',
    system: '📣',
  };

  icon(type: string): string {
    return NotificationBell.ICONS[type] ?? '🔔';
  }

  toggle(): void {
    if (this.open()) {
      this.open.set(false);
      return;
    }
    this.position();
    this.open.set(true);
  }

  /** Opens below the bell; only flips upward when there is no room below (e.g. phone bottom bar). */
  private position(): void {
    const el = this.trigger()?.nativeElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(360, vw - 16);
    const gap = 12;
    const center = r.left + r.width / 2;
    // align the panel's right edge with the bell, but keep it inside the viewport
    let left = r.right - width;
    if (left < 8) left = Math.min(r.left, vw - width - 8);
    left = Math.max(8, Math.min(left, vw - width - 8));
    const up = vh - r.bottom < 280 && r.top > vh - r.bottom;
    this.placement.set({
      top: up ? null : r.bottom + gap,
      bottom: up ? vh - r.top + gap : null,
      left,
      arrowX: Math.max(16, Math.min(center - left, width - 16)),
      up,
    });
  }

  @HostListener('window:resize')
  @HostListener('window:scroll')
  onViewportChange(): void {
    if (this.open()) this.position();
  }

  go(n: AppNotification): void {
    this.notifications.markRead(n);
    this.open.set(false);
    if (n.link) this.router.navigateByUrl(n.link);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target)) this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}
