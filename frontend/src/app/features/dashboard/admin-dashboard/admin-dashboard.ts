import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { form, FormField } from '@angular/forms/signals';
import { forkJoin } from 'rxjs';
import { CarService } from '../../../core/services/car.service';
import { UserService } from '../../../core/services/user.service';
import { ReportService } from '../../../core/services/report.service';
import { Car, CarStatus } from '../../../core/models/car.model';
import { User } from '../../../core/models/user.model';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

/**
 * Filter bar built with Angular's Signal Forms (@angular/forms/signals) instead of
 * Reactive/Template-driven forms: the model is a plain writable signal, `form()` wraps
 * it in a FieldTree, and `[formField]` two-way binds each control directly to a field.
 */
interface CarFilters {
  search: string;
  status: string;
}

@Component({
  selector: 'app-admin-dashboard',
  imports: [FormField, DecimalPipe, StatusBadge],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard {
  private carService = inject(CarService);
  private userService = inject(UserService);
  private reportService = inject(ReportService);

  totalUsers = signal(0);
  activeListings = signal(0);
  soldToday = signal(0);
  pendingReports = signal(0);

  cars = signal<Car[]>([]);
  loading = signal(true);
  actingId = signal<string | null>(null);

  filtersModel = signal<CarFilters>({ search: '', status: 'all' });
  filters = form(this.filtersModel);

  constructor() {
    this.loadStats();
    this.loadCars();
  }

  ownerName(car: Car): string {
    const owner = car.owner;
    if (owner && typeof owner === 'object') {
      const u = owner as User;
      return `${u.firstName} ${u.lastName.charAt(0)}.`;
    }
    return '—';
  }

  private loadStats(): void {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    forkJoin({
      users: this.userService.getAllUsers(),
      active: this.carService.getCars({ status: 'active', limit: 1 }),
      sold: this.carService.getCars({
        status: 'sold',
        'updatedAt[gte]': startOfDay.toISOString(),
        limit: 1,
      }),
      reports: this.reportService.getAllReports('pending'),
    }).subscribe((res) => {
      this.totalUsers.set(res.users.data.length);
      this.activeListings.set(res.active.data.pagination.total);
      this.soldToday.set(res.sold.data.pagination.total);
      this.pendingReports.set(res.reports.data.length);
    });
  }

  loadCars(): void {
    this.loading.set(true);
    const { search, status } = this.filtersModel();
    const params: Record<string, string | number> = { sort: '-createdAt', limit: 50 };
    if (search) params['title'] = search;
    if (status !== 'all') params['status'] = status;

    this.carService.getCars(params).subscribe({
      next: (res) => {
        this.cars.set(res.data.cars);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Lets the admin set a listing to any status directly (Pending/Active/Sold/Rejected). */
  changeStatus(car: Car, status: string): void {
    if (status === car.status) return;

    this.actingId.set(car._id);
    this.carService.updateStatus(car._id, status as CarStatus).subscribe({
      next: () => {
        this.actingId.set(null);
        this.loadCars();
        this.loadStats();
      },
      error: () => {
        this.actingId.set(null);
        this.loadCars(); // reset the dropdown back to the real status on failure
      },
    });
  }

  remove(car: Car): void {
    if (!confirm(`Remove "${car.brand} ${car.model} ${car.year}"? This cannot be undone.`)) return;

    this.actingId.set(car._id);
    this.carService.deleteCar(car._id).subscribe({
      next: () => {
        this.actingId.set(null);
        this.loadCars();
        this.loadStats();
      },
      error: () => this.actingId.set(null),
    });
  }
}
