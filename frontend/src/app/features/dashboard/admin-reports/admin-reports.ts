import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { Report, ReportStatus } from '../../../core/models/report.model';
import { Car } from '../../../core/models/car.model';
import { User } from '../../../core/models/user.model';
import { Pagination } from '../../../core/models/api-response.model';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { PaginationComponent } from '../../../shared/pagination/pagination';

@Component({
  selector: 'app-admin-reports',
  imports: [FormsModule, DatePipe, RouterLink, StatusBadge, PaginationComponent],
  templateUrl: './admin-reports.html',
  styleUrl: './admin-reports.css',
})
export class AdminReports {
  private reportService = inject(ReportService);
  private toast = inject(ToastService);

  reports = signal<Report[]>([]);
  pagination = signal<Pagination>({ total: 0, page: 1, limit: 20, totalPages: 1 });
  loading = signal(true);
  statusFilter = signal<'all' | ReportStatus>('pending');
  actingId = signal<string | null>(null);

  constructor() {
    this.load(1);
  }

  car(report: Report): Pick<Car, '_id' | 'brand' | 'model' | 'status'> | null {
    return report.car && typeof report.car === 'object' ? report.car : null;
  }

  reporterLabel(report: Report): string {
    const reporter = report.reportedBy;
    if (reporter && typeof reporter === 'object') {
      const u = reporter as Pick<User, 'firstName' | 'lastName'>;
      return `${u.firstName} ${u.lastName}`;
    }
    return '—';
  }

  load(page = this.pagination().page): void {
    this.loading.set(true);
    const current = this.statusFilter();
    this.reportService
      .getAllReports({ page, limit: this.pagination().limit, status: current === 'all' ? undefined : current })
      .subscribe({
        next: (res) => {
          this.reports.set(res.data.reports);
          this.pagination.set(res.data.pagination);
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
        this.toast.success('Report resolved; the reporter has been notified.');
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
