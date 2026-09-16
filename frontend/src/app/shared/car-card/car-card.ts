import { Component, computed, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Car } from '../../core/models/car.model';
import { carImageUrl } from '../../core/utils/image.util';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-car-card',
  imports: [RouterLink, StatusBadge, DecimalPipe],
  templateUrl: './car-card.html',
  styleUrl: './car-card.css',
})
export class CarCard {
  car = input.required<Car>();
  showStatus = input(false);
  removable = input(false);
  remove = output<void>();

  imageUrl = computed(() => carImageUrl(this.car().images?.[0]));

  onRemove(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.remove.emit();
  }
}
