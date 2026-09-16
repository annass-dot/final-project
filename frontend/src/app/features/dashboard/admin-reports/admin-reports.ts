import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../../core/services/report.service';
import { Report } from '../../../core/models/report.model';
import { Car } from '../../../core/models/car.model';
import { User } from '../../../core/models/user.model';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

@Component({
  selector: 'app-admin-reports',
  imports: [FormsModule, StatusBadge],
  templateUrl: './admin-reports.html',
  styleUrl: './admin-reports.css',
})
export class AdminReports {
  private reportService = inject(ReportService);

  reports = signal<Report[]>([]);
  loading = signal(true);
  statusFilter = signal<'all' | 'pending' | 'resolved'>('all');
  actingId = signal<string | null>(null);

  constructor() {
    this.load();
  }

  carLabel(report: Report): string {
    const car = report.car;
    if (car && typeof car === 'object') {
      const c = car as Pick<Car, 'brand' | 'model'>;
      return `${c.brand} ${c.model}`;
    }
    return '—';
  }

  reporterLabel(report: Report): string {
    const reporter = report.reportedBy;
    if (reporter && typeof reporter === 'object') {
      const u = reporter as Pick<User, 'firstName' | 'lastName'>;
      return `${u.firstName} ${u.lastName}`;
    }
    return '—';
  }

  load(): void {
    this.loading.set(true);
    const current = this.statusFilter();
    const status = current === 'all' ? undefined : (current as 'pending' | 'resolved');
    this.reportService.getAllReports(status).subscribe({
      next: (res) => {
        this.reports.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  resolve(report: Report): void {
    this.actingId.set(report._id);
    this.reportService.updateStatus(report._id, 'resolved').subscribe({
      next: () => {
        this.actingId.set(null);
        this.load();
      },
      error: () => this.actingId.set(null),
    });
  }

  dismiss(report: Report): void {
    if (!confirm('Dismiss and delete this report?')) return;

    this.actingId.set(report._id);
    this.reportService.deleteReport(report._id).subscribe({
      next: () => {
        this.actingId.set(null);
        this.load();
      },
      error: () => this.actingId.set(null),
    });
  }
}
