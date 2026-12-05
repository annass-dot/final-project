import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaginatedCars } from '../models/api-response.model';
import { Car, CarStatus } from '../models/car.model';

@Injectable({ providedIn: 'root' })
export class CarService {
  private readonly apiUrl = `${environment.apiUrl}/cars`;

  constructor(private http: HttpClient) {}

  getCars(params: Record<string, string | number> = {}): Observable<ApiResponse<PaginatedCars<Car>>> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        httpParams = httpParams.set(key, value);
      }
    });
    return this.http.get<ApiResponse<PaginatedCars<Car>>>(this.apiUrl, { params: httpParams });
  }

  getMyCars(): Observable<ApiResponse<Car[]>> {
    return this.http.get<ApiResponse<Car[]>>(`${this.apiUrl}/mine`);
  }

  getCarById(id: string): Observable<ApiResponse<Car>> {
    return this.http.get<ApiResponse<Car>>(`${this.apiUrl}/${id}`);
  }

  createCar(formData: FormData): Observable<ApiResponse<Car>> {
    return this.http.post<ApiResponse<Car>>(this.apiUrl, formData);
  }

  updateCar(id: string, formData: FormData): Observable<ApiResponse<Car>> {
    return this.http.patch<ApiResponse<Car>>(`${this.apiUrl}/${id}`, formData);
  }

  updateStatus(id: string, status: CarStatus, reason?: string): Observable<ApiResponse<Car>> {
    return this.http.patch<ApiResponse<Car>>(`${this.apiUrl}/${id}/status`, reason ? { status, reason } : { status });
  }

  deleteCar(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/${id}`);
  }
}
