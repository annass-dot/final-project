import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CarService } from '../../../core/services/car.service';
import { CITIES } from '../../../core/models/car.model';
import { carImageUrl } from '../../../core/utils/image.util';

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
  selector: 'app-car-form',
  imports: [ReactiveFormsModule],
  templateUrl: './car-form.html',
  styleUrl: './car-form.css',
})
export class CarForm {
  private fb = inject(FormBuilder);
  private carService = inject(CarService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  brands = BRANDS;
  cities = CITIES;
  years = Array.from({ length: 30 }, (_, i) => new Date().getFullYear() + 1 - i);

  carId = this.route.snapshot.paramMap.get('id');
  isEdit = !!this.carId;

  loading = signal(this.isEdit);
  saving = signal(false);
  errorMessage = signal<string | null>(null);
  existingImages = signal<string[]>([]);
  newPreviews = signal<string[]>([]);
  private newFiles: File[] = [];

  carImageUrl = carImageUrl;

  form = this.fb.nonNullable.group({
    brand: ['', Validators.required],
    model: ['', Validators.required],
    year: [new Date().getFullYear(), Validators.required],
    condition: ['used', Validators.required],
    mileage: [0, [Validators.min(0)]],
    price: [0, [Validators.required, Validators.min(0)]],
    fuelType: ['petrol'],
    transmission: ['automatic'],
    color: [''],
    city: ['', Validators.required],
    description: [''],
  });

  constructor() {
    if (this.isEdit && this.carId) {
      this.carService.getCarById(this.carId).subscribe({
        next: (res) => {
          const car = res.data;
          this.form.patchValue({
            brand: car.brand,
            model: car.model,
            year: car.year,
            condition: car.condition,
            mileage: car.mileage ?? 0,
            price: car.price,
            fuelType: car.fuelType ?? 'petrol',
            transmission: car.transmission ?? 'automatic',
            color: car.color ?? '',
            city: car.city,
            description: car.description ?? '',
          });
          this.existingImages.set(car.images ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.errorMessage.set('Could not load this listing.');
        },
      });
    }
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []).slice(0, 10);
    this.newFiles = files;

    const previews: string[] = [];
    let loaded = 0;
    if (files.length === 0) {
      this.newPreviews.set([]);
      return;
    }
    files.forEach((file, i) => {
      const reader = new FileReader();
      reader.onload = () => {
        previews[i] = reader.result as string;
        loaded++;
        if (loaded === files.length) this.newPreviews.set([...previews]);
      };
      reader.readAsDataURL(file);
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const values = this.form.getRawValue();
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => {
      formData.append(key, String(value ?? ''));
    });
    if (!this.isEdit) {
      const title = `${values.brand} ${values.model} ${values.year} #${Date.now().toString().slice(-5)}`;
      formData.append('title', title);
    }
    this.newFiles.forEach((file) => formData.append('images', file));

    const request$ = this.isEdit
      ? this.carService.updateCar(this.carId!, formData)
      : this.carService.createCar(formData);

    request$.subscribe({
      next: (res) => {
        this.saving.set(false);
        this.router.navigate(['/cars', res.data._id]);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message || 'Could not save this listing.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(this.isEdit ? ['/cars', this.carId] : ['/']);
  }
}
