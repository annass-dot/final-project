import { Component, computed, inject, signal, HostListener } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CarService } from '../../../core/services/car.service';
import { UserService } from '../../../core/services/user.service';
import { ReportService } from '../../../core/services/report.service';
import { AuthService } from '../../../core/services/auth.service';
import { Car } from '../../../core/models/car.model';
import { User } from '../../../core/models/user.model';
import { carImageUrl, userImageUrl } from '../../../core/utils/image.util';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

@Component({
  selector: 'app-car-details',
  imports: [RouterLink, FormsModule, DecimalPipe, StatusBadge],
  templateUrl: './car-details.html',
  styleUrl: './car-details.css',
})
export class CarDetails {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private carService = inject(CarService);
  private userService = inject(UserService);
  private reportService = inject(ReportService);
  auth = inject(AuthService);

  car = signal<Car | null>(null);
  loading = signal(true);
  activePhotoIndex = signal(0);

  // Lightbox / zoom state
  lightboxOpen = signal(false);
  zoom = signal(1);
  panX = signal(0);
  panY = signal(0);
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;

  showPhone = signal(false);
  showChatInfo = signal(false);
  showReportForm = signal(false);
  reportSent = signal(false);
  savingFavorite = signal(false);

  /**
   * Template-driven form field: plain (non-signal) property bound with classic
   * two-way `[(ngModel)]` inside a `<form #reportForm="ngForm">`, validated via
   * template attributes (`required`, `minlength`) rather than a component FormGroup.
   */
  reportReason = '';

  carId = this.route.snapshot.paramMap.get('id')!;

  owner = computed(() => {
    const owner = this.car()?.owner;
    return owner && typeof owner === 'object' ? (owner as User) : null;
  });

  images = computed(() => this.car()?.images ?? []);
  imageUrls = computed(() => this.images().map((f) => carImageUrl(f)));
  activeImageUrl = computed(() => carImageUrl(this.images()[this.activePhotoIndex()]));
  ownerImageUrl = computed(() => userImageUrl(this.owner()?.imageUrl));

  imageTransform = computed(
    () => `translate(${this.panX()}px, ${this.panY()}px) scale(${this.zoom()})`
  );

  isOwnCar = computed(() => {
    const user = this.auth.currentUser();
    return !!user && !!this.owner() && user._id === this.owner()!._id;
  });

  isFavorite = computed(() => {
    const user = this.auth.currentUser();
    return !!user?.favoriteCars?.includes(this.carId);
  });

  constructor() {
    this.carService.getCarById(this.carId).subscribe({
      next: (res) => {
        this.car.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  selectPhoto(index: number): void {
    this.activePhotoIndex.set(index);
    this.resetZoom();
  }

  // ---- Lightbox ----
  openLightbox(index?: number): void {
    if (!this.images().length) return;
    if (index !== undefined) this.activePhotoIndex.set(index);
    this.resetZoom();
    this.lightboxOpen.set(true);
    document.body.style.overflow = 'hidden';
  }

  closeLightbox(): void {
    this.lightboxOpen.set(false);
    this.resetZoom();
    document.body.style.overflow = '';
  }

  nextPhoto(): void {
    const count = this.images().length;
    if (count < 2) return;
    this.activePhotoIndex.set((this.activePhotoIndex() + 1) % count);
    this.resetZoom();
  }

  prevPhoto(): void {
    const count = this.images().length;
    if (count < 2) return;
    this.activePhotoIndex.set((this.activePhotoIndex() - 1 + count) % count);
    this.resetZoom();
  }

  // ---- Zoom / pan ----
  zoomIn(): void {
    this.zoom.set(Math.min(MAX_ZOOM, +(this.zoom() + ZOOM_STEP).toFixed(2)));
  }

  zoomOut(): void {
    const next = Math.max(MIN_ZOOM, +(this.zoom() - ZOOM_STEP).toFixed(2));
    this.zoom.set(next);
    if (next === 1) {
      this.panX.set(0);
      this.panY.set(0);
    }
  }

  resetZoom(): void {
    this.zoom.set(1);
    this.panX.set(0);
    this.panY.set(0);
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY < 0) this.zoomIn();
    else this.zoomOut();
  }

  onPointerDown(event: PointerEvent): void {
    if (this.zoom() <= 1) return;
    this.dragging = true;
    this.dragStartX = event.clientX - this.panX();
    this.dragStartY = event.clientY - this.panY();
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.dragging) return;
    this.panX.set(event.clientX - this.dragStartX);
    this.panY.set(event.clientY - this.dragStartY);
  }

  onPointerUp(): void {
    this.dragging = false;
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.lightboxOpen()) return;
    switch (event.key) {
      case 'Escape':
        this.closeLightbox();
        break;
      case 'ArrowRight':
        this.nextPhoto();
        break;
      case 'ArrowLeft':
        this.prevPhoto();
        break;
      case '+':
      case '=':
        this.zoomIn();
        break;
      case '-':
      case '_':
        this.zoomOut();
        break;
    }
  }

  toggleFavorite(): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { redirectTo: `/cars/${this.carId}` } });
      return;
    }

    this.savingFavorite.set(true);
    const request$ = this.isFavorite()
      ? this.userService.removeFavorite(this.carId)
      : this.userService.addFavorite(this.carId);

    request$.subscribe({
      next: (res) => {
        this.savingFavorite.set(false);
        const user = this.auth.currentUser();
        if (user) this.auth.updateStoredUser({ ...user, favoriteCars: res.data });
      },
      error: () => this.savingFavorite.set(false),
    });
  }

  submitReport(): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { redirectTo: `/cars/${this.carId}` } });
      return;
    }

    this.reportService.createReport(this.carId, this.reportReason).subscribe({
      next: () => {
        this.reportSent.set(true);
        this.showReportForm.set(false);
      },
    });
  }
}
