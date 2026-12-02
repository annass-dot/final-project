import { Component, computed, inject, signal, HostListener } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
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
import { ChatService } from '../../../core/services/chat.service';
import { ReviewService } from '../../../core/services/review.service';
import { ToastService } from '../../../core/services/toast.service';
import { RatingSummary, Review } from '../../../core/models/social.model';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

@Component({
  selector: 'app-car-details',
  imports: [RouterLink, FormsModule, DecimalPipe, DatePipe, StatusBadge],
  templateUrl: './car-details.html',
  styleUrl: './car-details.css',
})
export class CarDetails {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private carService = inject(CarService);
  private userService = inject(UserService);
  private reportService = inject(ReportService);
  private chatService = inject(ChatService);
  private reviewService = inject(ReviewService);
  private toast = inject(ToastService);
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

  // reviews of the seller
  reviews = signal<Review[]>([]);
  ratingSummary = signal<RatingSummary>({ average: 0, count: 0 });
  reviewRating = 5;
  reviewComment = '';
  reviewError = signal<string | null>(null);
  reviewSent = signal(false);
  startingChat = signal(false);
  stars = [1, 2, 3, 4, 5];

  constructor() {
    this.carService.getCarById(this.carId).subscribe({
      next: (res) => {
        this.car.set(res.data);
        if (res.data.sellerRating) this.ratingSummary.set(res.data.sellerRating);
        this.loading.set(false);
        const owner = this.owner();
        if (owner) this.loadReviews(owner._id);
      },
      error: () => this.loading.set(false),
    });
  }

  private loadReviews(sellerId: string): void {
    this.reviewService.forSeller(sellerId).subscribe({
      next: (res) => {
        this.reviews.set(res.data.reviews);
        this.ratingSummary.set(res.data.summary);
      },
      error: () => {},
    });
  }

  private requireLogin(): boolean {
    if (this.auth.isLoggedIn()) return true;
    this.router.navigate(['/login'], { queryParams: { redirectTo: `/cars/${this.carId}` } });
    return false;
  }

  /** Opens (or resumes) a real-time chat with the seller. */
  startChat(): void {
    if (!this.requireLogin()) return;
    this.startingChat.set(true);
    this.chatService.start(this.carId).subscribe({
      next: (res) => this.router.navigate(['/dashboard/messages', res.data._id]),
      error: () => this.startingChat.set(false),
    });
  }

  submitReview(): void {
    if (!this.requireLogin()) return;
    this.reviewError.set(null);
    this.reviewService.create(this.carId, this.reviewRating, this.reviewComment.trim()).subscribe({
      next: () => {
        this.reviewSent.set(true);
        this.toast.success('Thanks for your review!');
        const owner = this.owner();
        if (owner) this.loadReviews(owner._id);
      },
      error: (err) => this.reviewError.set(err.error?.message || 'Could not submit your review.'),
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

  reportError = signal<string | null>(null);

  submitReport(): void {
    if (!this.requireLogin()) return;
    this.reportError.set(null);
    this.reportService.createReport(this.carId, this.reportReason).subscribe({
      next: () => {
        this.reportSent.set(true);
        this.showReportForm.set(false);
      },
      error: (err) => this.reportError.set(err.error?.message || 'Could not submit the report.'),
    });
  }
}
