import { Component, inject, signal } from '@angular/core';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';
import { Car } from '../../core/models/car.model';
import { CarCard } from '../../shared/car-card/car-card';

@Component({
  selector: 'app-saved-cars',
  imports: [CarCard],
  templateUrl: './saved-cars.html',
  styleUrl: './saved-cars.css',
})
export class SavedCars {
  private userService = inject(UserService);
  private auth = inject(AuthService);

  cars = signal<Car[]>([]);
  loading = signal(true);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.userService.getFavorites().subscribe({
      next: (res) => {
        this.cars.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  unsave(car: Car): void {
    this.userService.removeFavorite(car._id).subscribe({
      next: (res) => {
        this.cars.set(this.cars().filter((c) => c._id !== car._id));
        const user = this.auth.currentUser();
        if (user) this.auth.updateStoredUser({ ...user, favoriteCars: res.data });
      },
    });
  }
}
