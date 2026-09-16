import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { CarService } from '../../core/services/car.service';
import { Car } from '../../core/models/car.model';
import { CarCard } from '../../shared/car-card/car-card';

const BRANDS = [
  'Toyota',
  'Hyundai',
  'Kia',
  'Nissan',
  'Chevrolet',
  'BMW',
  'Mercedes-Benz',
  'Fiat',
  'Mitsubishi',
  'MG',
];

@Component({
  selector: 'app-home',
  imports: [ReactiveFormsModule, CarCard],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private fb = inject(FormBuilder);
  private carService = inject(CarService);
  private router = inject(Router);

  brands = BRANDS;
  years = Array.from({ length: 20 }, (_, i) => new Date().getFullYear() - i);

  recentCars = signal<Car[]>([]);
  loading = signal(true);

  searchForm = this.fb.nonNullable.group({
    brand: [''],
    model: [''],
    year: [''],
    maxPrice: [''],
  });

  constructor() {
    this.carService.getCars({ status: 'active', limit: 3, sort: '-createdAt' }).subscribe({
      next: (res) => {
        this.recentCars.set(res.data.cars);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  search(): void {
    const { brand, model, year, maxPrice } = this.searchForm.getRawValue();
    const queryParams: Record<string, string> = {};
    if (brand) queryParams['brand'] = brand;
    if (model) queryParams['model'] = model;
    if (year) queryParams['year[gte]'] = year;
    if (maxPrice) queryParams['price[lte]'] = maxPrice;

    this.router.navigate(['/cars'], { queryParams });
  }
}
