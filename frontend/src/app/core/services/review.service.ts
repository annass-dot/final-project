import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Paginated } from '../models/api-response.model';
import { RatingSummary, Review } from '../models/social.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private http = inject(HttpClient);

  forSeller(sellerId: string): Observable<ApiResponse<Paginated<'reviews', Review> & { summary: RatingSummary }>> {
    return this.http.get<ApiResponse<Paginated<'reviews', Review> & { summary: RatingSummary }>>(
      `${environment.apiUrl}/users/${sellerId}/reviews`
    );
  }

  create(car: string, rating: number, comment: string): Observable<ApiResponse<Review>> {
    return this.http.post<ApiResponse<Review>>(`${environment.apiUrl}/reviews`, { car, rating, comment });
  }
}
