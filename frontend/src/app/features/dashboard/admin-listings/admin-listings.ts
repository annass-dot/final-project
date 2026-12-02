import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DecimalPipe, DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { CarService } from '../../../core/services/car.service';
import { ToastService } from '../../../core/services/toast.service';
import { Car, CarStatus, CITIES } from '../../../core/models/car.model';
import { Pagination } from '../../../core/models/api-response.model';
import { User } from '../../../core/models/user.model';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { PaginationComponent } from '../../../shared/pagination/pagination';

/** Moderation queue: server-side pagination, multi-criteria filtering, approve/reject workflow. */
@Component({
  selector: 'app-admin-listings',
  imports: [ReactiveFormsModule, DecimalPipe, DatePipe, RouterLink, StatusBadge, PaginationComponent],
  templateUrl: './admin-listings.html',
  styleUrl: './admin-listings.css',
})
export class AdminListings {
  private carService = inject(CarService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  cities = CITIES;
  cars = signal<Car[]>([]);
  pagination = signal<Pagination>({ total: 0, page: 1, limit: 15, totalPages: 1 });
  loading = signal(true);
  actingId = signal<string | null>(null);
  rejecting = signal<Car | null>(null);
  rejectReason = signal('');

  filters = this.fb.nonNullable.group({
    q: [''],
    status: [this.route.snapshot.queryParamMap.get('status') ?? 'all'],
    city: [''],
    minPrice: [''],
    maxPrice: [''],
    sort: ['-createdAt'],
  });

  constructor() {
    // re-query as the moderator types/selects (debounced), always from page 1
    this.filters.valueChanges
      .pipe(debounceTime(350), distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(1));
    this.load(1);
  }

  ownerName(car: Car): string {
    const owner = car.owner as User | null;
    return owner && typeof owner === 'object' ? `${owner.firstName} ${owner.lastName}` : '—';
  }

  load(page = this.pagination().page): void {
    this.loading.set(true);
    const f = this.filters.getRawValue();
    const params: Record<string, string | number> = { page, limit: this.pagination().limit, sort: f.sort };
    if (f.q.trim()) params['q'] = f.q.trim();
    if (f.status !== 'all') params['status'] = f.status;
    if (f.city) params['city'] = f.city;
    if (f.minPrice) params['price[gte]'] = f.minPrice;
    if (f.maxPrice) params['price[lte]'] = f.maxPrice;

    this.carService.getCars(params).subscribe({
      next: (res) => {
        this.cars.set(res.data.cars);
        this.pagination.set(res.data.pagination);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  resetFilters(): void {
    this.filters.reset({ q: '', status: 'all', city: '', minPrice: '', maxPrice: '', sort: '-createdAt' });
  }

  setStatus(car: Car, status: CarStatus, reason?: string): void {
    this.actingId.set(car._id);
    this.carService.updateStatus(car._id, status, reason).subscribe({
      next: () => {
        this.actingId.set(null);
        this.rejecting.set(null);
        this.toast.success(`"${car.title}" is now ${status}.`);
        this.load();
      },
      error: () => this.actingId.set(null),
    });
  }

  openReject(car: Car): void {
    this.rejectReason.set('');
    this.rejecting.set(car);
  }

  confirmReject(): void {
    const car = this.rejecting();
    if (car) this.setStatus(car, 'rejected', this.rejectReason().trim() || undefined);
  }

  remove(car: Car): void {
    if (!confirm(`Remove "${car.brand} ${car.model} ${car.year}"? This cannot be undone.`)) return;
    this.actingId.set(car._id);
    this.carService.deleteCar(car._id).subscribe({
      next: () => {
        this.actingId.set(null);
        this.toast.success('Listing removed.');
        this.load();
      },
      error: () => this.actingId.set(null),
    });
  }
}
