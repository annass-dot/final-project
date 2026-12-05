import { TestBed } from '@angular/core/testing';
import { PaginationComponent } from './pagination/pagination';
import { StatusBadge } from './status-badge/status-badge';
import { carImageUrl, userImageUrl } from '../core/utils/image.util';

describe('PaginationComponent', () => {
  const setup = (page: number, totalPages: number) => {
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('pagination', { total: totalPages * 10, page, limit: 10, totalPages });
    fixture.detectChanges();
    return fixture;
  };

  it('disables "Prev" on the first page and emits the next page number', () => {
    const fixture = setup(1, 3);
    const emitted: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => emitted.push(p));

    const [prev, next] = fixture.nativeElement.querySelectorAll('button');
    expect(prev.disabled).toBe(true);
    next.click();
    expect(emitted).toEqual([2]);
  });

  it('renders nothing when there is a single page', () => {
    const fixture = setup(1, 1);
    expect(fixture.nativeElement.querySelector('.pagination')).toBeNull();
  });
});

describe('StatusBadge', () => {
  it('maps statuses to labels and colour classes', () => {
    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('status', 'rejected');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement.querySelector('.badge');
    expect(el.textContent?.trim()).toBe('Rejected');
    expect(el.classList).toContain('badge-danger');
  });
});

describe('image utils', () => {
  it('passes Cloudinary URLs through and builds URLs for legacy filenames', () => {
    expect(carImageUrl('https://res.cloudinary.com/demo/car.jpg')).toBe('https://res.cloudinary.com/demo/car.jpg');
    expect(carImageUrl('car-1.jpg')).toMatch(/\/uploads\/cars\/car-1\.jpg$/);
    expect(userImageUrl('default-user.webp')).toBeNull();
    expect(carImageUrl(undefined)).toBeNull();
  });
});
