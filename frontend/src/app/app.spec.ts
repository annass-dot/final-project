import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';
import { ToastService } from './core/services/toast.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('renders a skip link for keyboard users', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const skip: HTMLAnchorElement = fixture.nativeElement.querySelector('.skip-link');
    expect(skip.textContent).toContain('Skip to main content');
  });

  it('announces toasts in an aria-live region', () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(ToastService).success('Saved!');
    fixture.detectChanges();
    const region: HTMLElement = fixture.nativeElement.querySelector('[aria-live="polite"]');
    expect(region.textContent).toContain('Saved!');
  });
});
