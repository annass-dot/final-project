import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toast-stack" role="status" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast-' + t.kind">
          <span>{{ t.text }}</span>
          <button type="button" class="toast-close" (click)="toast.dismiss(t.id)" aria-label="Dismiss notification">
            ✕
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        right: 1rem;
        bottom: 1rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        z-index: 2000;
        max-width: min(380px, calc(100vw - 2rem));
      }
      .toast {
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 0.75rem 1rem;
        border-radius: var(--radius);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
        background: var(--navy);
        color: #fff;
        font-size: 0.92rem;
      }
      .toast-success {
        background: #1e6b31;
      }
      .toast-error {
        background: #a5281d;
      }
      .toast span {
        flex: 1;
      }
      .toast-close {
        background: none;
        border: none;
        color: inherit;
        cursor: pointer;
        font-size: 0.9rem;
      }
    `,
  ],
})
export class Toasts {
  toast = inject(ToastService);
}
