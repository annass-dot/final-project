import { Component, ElementRef, HostListener, inject, input, signal } from '@angular/core';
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
        type="button"
        class="bell"
        [class.dark]="variant() === 'dark'"
        (click)="open.set(!open())"
        [attr.aria-expanded]="open()"
        aria-haspopup="true"
        [attr.aria-label]="'Notifications, ' + notifications.unread() + ' unread'"
      >
        <span aria-hidden="true">🔔</span>
        @if (notifications.unread() > 0) {
          <span class="count" aria-hidden="true">{{ notifications.unread() > 9 ? '9+' : notifications.unread() }}</span>
        }
      </button>

      @if (open()) {
        <div class="panel" role="dialog" aria-label="Notifications">
          <div class="panel-head">
            <strong>Notifications</strong>
            @if (notifications.unread() > 0) {
              <button type="button" class="link-btn" (click)="notifications.markAllRead()">Mark all read</button>
            }
          </div>
          <ul>
            @for (n of notifications.items(); track n._id) {
              <li>
                <button type="button" class="item" [class.unread]="!n.read" (click)="go(n)">
                  <span class="title">{{ n.title }}</span>
                  @if (n.body) {
                    <span class="body">{{ n.body }}</span>
                  }
                  <span class="time">{{ n.createdAt | date: 'MMM d, h:mm a' }}</span>
                </button>
              </li>
            } @empty {
              <li class="empty">You're all caught up.</li>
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
        background: transparent;
        border: none;
        cursor: pointer;
        font-size: 1.15rem;
        padding: 0.35rem;
        border-radius: 6px;
        line-height: 1;
      }
      .count {
        position: absolute;
        top: -4px;
        right: -6px;
        background: #fff;
        color: #a5281d;
        border-radius: 999px;
        font-size: 0.7rem;
        font-weight: 800;
        padding: 1px 5px;
        border: 1px solid #a5281d;
      }
      .bell.dark .count {
        background: #a5281d;
        color: #fff;
      }
      .panel {
        position: absolute;
        right: 0;
        top: calc(100% + 8px);
        width: min(340px, calc(100vw - 2rem));
        background: #fff;
        color: var(--text);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
        z-index: 1500;
      }
      .bell.dark + .panel {
        left: 0;
        right: auto;
        top: auto;
        bottom: calc(100% + 8px);
      }
      .panel-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.75rem 1rem;
        border-bottom: 1px solid var(--border);
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
        max-height: 360px;
        overflow-y: auto;
      }
      .item {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
        width: 100%;
        text-align: left;
        padding: 0.7rem 1rem;
        background: none;
        border: none;
        border-bottom: 1px solid var(--border);
        cursor: pointer;
        font: inherit;
        color: inherit;
      }
      .item:hover {
        background: #f7f7f7;
      }
      .item.unread {
        background: #fff6f5;
        border-left: 3px solid var(--primary);
      }
      .title {
        font-weight: 600;
        font-size: 0.9rem;
      }
      .body,
      .time {
        font-size: 0.8rem;
        color: var(--text-muted);
      }
      .empty {
        padding: 1.25rem 1rem;
        color: var(--text-muted);
        text-align: center;
      }
      .link-btn {
        background: none;
        border: none;
        color: var(--primary-dark);
        cursor: pointer;
        font-weight: 600;
        font-size: 0.82rem;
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
