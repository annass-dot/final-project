import { Component, inject, signal } from '@angular/core';
import { DatePipe, JsonPipe } from '@angular/common';
import { AdminService } from '../../../core/services/admin.service';
import { AuditLogEntry } from '../../../core/models/social.model';
import { Pagination } from '../../../core/models/api-response.model';
import { PaginationComponent } from '../../../shared/pagination/pagination';

/** Admin-only, read-only trail of privileged actions (moderation, role changes, deletions). */
@Component({
  selector: 'app-audit-log',
  imports: [DatePipe, JsonPipe, PaginationComponent],
  template: `
    <h1 class="page-heading">Audit log</h1>
    <p class="text-muted mb-2">Every moderation decision, role change and deletion performed by staff.</p>

    @if (loading()) {
      <p class="text-muted">Loading…</p>
    } @else if (logs().length === 0) {
      <div class="empty-state">No staff actions recorded yet.</div>
    } @else {
      <div class="table-wrap">
        <table class="data-table">
          <caption class="sr-only">Audit log</caption>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Who</th>
              <th scope="col">Action</th>
              <th scope="col">Target</th>
              <th scope="col">Details</th>
            </tr>
          </thead>
          <tbody>
            @for (log of logs(); track log._id) {
              <tr>
                <td>{{ log.createdAt | date: 'MMM d, y h:mm a' }}</td>
                <td>
                  @if (log.actor) {
                    {{ log.actor.firstName }} {{ log.actor.lastName }}
                    <span class="badge badge-neutral">{{ log.actor.role }}</span>
                  } @else {
                    <span class="text-muted">Deleted user</span>
                  }
                </td>
                <td><code>{{ log.action }}</code></td>
                <td>{{ log.targetType }}</td>
                <td class="meta">{{ log.meta ? (log.meta | json) : '—' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [pagination]="pagination()" (pageChange)="load($event)" />
    }
  `,
  styles: [
    `
      .meta {
        font-family: ui-monospace, monospace;
        font-size: 0.78rem;
        max-width: 280px;
        word-break: break-word;
      }
    `,
  ],
})
export class AuditLog {
  private admin = inject(AdminService);

  logs = signal<AuditLogEntry[]>([]);
  pagination = signal<Pagination>({ total: 0, page: 1, limit: 25, totalPages: 1 });
  loading = signal(true);

  constructor() {
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.admin.getAuditLogs({ page, limit: 25 }).subscribe({
      next: (res) => {
        this.logs.set(res.data.logs);
        this.pagination.set(res.data.pagination);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
