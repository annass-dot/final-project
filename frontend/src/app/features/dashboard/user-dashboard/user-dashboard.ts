import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CarService } from '../../../core/services/car.service';
import { Car, CarStatus } from '../../../core/models/car.model';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

@Component({
  selector: 'app-user-dashboard',
  imports: [RouterLink, FormsModule, DecimalPipe, StatusBadge],
  templateUrl: './user-dashboard.html',
  styleUrl: './user-dashboard.css',
})
export class UserDashboard {
  private carService = inject(CarService);

  cars = signal<Car[]>([]);
  loading = signal(true);
  statusFilter = signal('all');
  actingId = signal<string | null>(null);

  activeCount = computed(() => this.cars().filter((c) => c.status === 'active').length);
  soldCount = computed(() => this.cars().filter((c) => c.status === 'sold').length);
  totalViews = computed(() => this.cars().reduce((sum, c) => sum + (c.views ?? 0), 0));
  totalSaved = computed(() => this.cars().reduce((sum, c) => sum + (c.inquiries ?? 0), 0));

  filteredCars = computed(() => {
    const status = this.statusFilter();
    return status === 'all' ? this.cars() : this.cars().filter((c) => c.status === status);
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.carService.getMyCars().subscribe({
      next: (res) => {
        this.cars.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  markSold(car: Car): void {
    this.actingId.set(car._id);
    this.carService.updateStatus(car._id, 'sold' as CarStatus).subscribe({
      next: () => {
        this.actingId.set(null);
        this.load();
      },
      error: () => this.actingId.set(null),
    });
  }

  deleteCar(car: Car): void {
    if (!confirm(`Delete "${car.brand} ${car.model} ${car.year}"? This cannot be undone.`)) return;

    this.actingId.set(car._id);
    this.carService.deleteCar(car._id).subscribe({
      next: () => {
        this.actingId.set(null);
        this.load();
      },
      error: () => this.actingId.set(null),
    });
  }
}
