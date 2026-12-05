import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ChartPoint, DashboardStats } from '../../../core/models/social.model';
import { ChartComponent } from '../../../shared/chart/chart';

/** Analytics overview for moderators and admins, driven by server-side aggregations. */
@Component({
  selector: 'app-admin-dashboard',
  imports: [ChartComponent, DecimalPipe, TitleCasePipe, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  auth = inject(AuthService);

  stats = signal<DashboardStats | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  sendingReport = signal(false);

  /** Chart inputs are derived once per stats load (stable references = no re-render loops). */
  charts = computed(() => {
    const s = this.stats();
    if (!s) return null;
    const cap = (l: string) => l.charAt(0).toUpperCase() + l.slice(1);
    const single = (points: ChartPoint[], label: string) => ({
      labels: points.map((p) => cap(p.label)),
      series: [{ label, data: points.map((p) => p.value) }],
    });
    return {
      monthly: {
        labels: s.listingsPerMonth.map((r) => r.month),
        series: [
          { label: 'Listed', data: s.listingsPerMonth.map((r) => r.listed) },
          { label: 'Sold', data: s.listingsPerMonth.map((r) => r.sold) },
        ],
      },
      status: single(s.listingsByStatus, 'Listings'),
      brand: single(s.listingsByBrand, 'Listings'),
      category: single(s.avgPriceByCategory, 'Average price'),
      city: single(s.listingsByCity, 'Listings'),
    };
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.getStats().subscribe({
      next: (res) => {
        this.stats.set(res.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Could not load statistics.');
        this.loading.set(false);
      },
    });
  }

  emailReport(): void {
    this.sendingReport.set(true);
    this.admin.requestPlatformReport().subscribe({
      next: (res) => {
        this.sendingReport.set(false);
        this.toast.success(res.message);
      },
      error: () => this.sendingReport.set(false),
    });
  }
}
