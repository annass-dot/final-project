import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CarService } from '../../../core/services/car.service';
import { Car, CITIES } from '../../../core/models/car.model';
import { Pagination } from '../../../core/models/api-response.model';
import { CarCard } from '../../../shared/car-card/car-card';
import { PaginationComponent } from '../../../shared/pagination/pagination';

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
  selector: 'app-browse-cars',
  imports: [ReactiveFormsModule, CarCard, PaginationComponent],
  templateUrl: './browse-cars.html',
  styleUrl: './browse-cars.css',
})
export class BrowseCars {
  private fb = inject(FormBuilder);
  private carService = inject(CarService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  brands = BRANDS;
  cities = CITIES;

  cars = signal<Car[]>([]);
  pagination = signal<Pagination>({ total: 0, page: 1, limit: 9, totalPages: 1 });
  loading = signal(true);

  /** Extra filter params (e.g. price[lte], model) forwarded from Home's search that don't have a dedicated control here. */
  private carriedParams: Record<string, string> = {};
  private currentPage = 1;

  filterForm = this.fb.nonNullable.group({
    brand: [''],
    city: [''],
    condition: [''],
    sort: ['-createdAt'],
    minYear: [''],
  });

  constructor() {
    const query = this.route.snapshot.queryParamMap;
    const known = new Set(['brand', 'city', 'condition', 'sort', 'year[gte]', 'page']);

    query.keys.forEach((key) => {
      if (!known.has(key)) this.carriedParams[key] = query.get(key)!;
    });

    this.filterForm.patchValue({
      brand: query.get('brand') ?? '',
      city: query.get('city') ?? '',
      condition: query.get('condition') ?? '',
      sort: query.get('sort') ?? '-createdAt',
      minYear: query.get('year[gte]') ?? '',
    });
    this.currentPage = Number(query.get('page')) || 1;

    this.fetch();
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.fetch();
  }

  resetFilters(): void {
    this.filterForm.reset({ brand: '', city: '', condition: '', sort: '-createdAt', minYear: '' });
    this.carriedParams = {};
    this.currentPage = 1;
    this.fetch();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.fetch();
  }

  private buildParams(): Record<string, string | number> {
    const { brand, city, condition, sort, minYear } = this.filterForm.getRawValue();

    const params: Record<string, string | number> = {
      ...this.carriedParams,
      status: 'active',
      page: this.currentPage,
      limit: this.pagination().limit,
      sort,
    };

    if (brand) params['brand'] = brand;
    if (city) params['city'] = city;
    if (condition) params['condition'] = condition;
    if (minYear) params['year[gte]'] = minYear;

    return params;
  }

  private fetch(): void {
    this.loading.set(true);
    this.updateUrl();

    this.carService.getCars(this.buildParams()).subscribe({
      next: (res) => {
        this.cars.set(res.data.cars);
        this.pagination.set(res.data.pagination);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private updateUrl(): void {
    const params = this.buildParams();
    delete params['status'];
    delete params['limit'];
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      replaceUrl: true,
    });
  }
}
