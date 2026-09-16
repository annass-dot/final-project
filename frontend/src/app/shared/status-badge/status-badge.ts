import { Component, computed, input } from '@angular/core';
import { CarStatus } from '../../core/models/car.model';

const LABELS: Record<string, string> = {
  active: 'Active',
  pending: 'Pending',
  sold: 'Sold',
  rejected: 'Rejected',
  resolved: 'Resolved',
};

const CLASSES: Record<string, string> = {
  active: 'badge-success',
  pending: 'badge-warn',
  sold: 'badge-danger',
  rejected: 'badge-danger',
  resolved: 'badge-success',
};

@Component({
  selector: 'app-status-badge',
  imports: [],
  template: `<span class="badge" [class]="badgeClass()">{{ label() }}</span>`,
})
export class StatusBadge {
  status = input.required<CarStatus | string>();

  label = computed(() => LABELS[this.status()] ?? this.status());
  badgeClass = computed(() => CLASSES[this.status()] ?? 'badge-neutral');
}
