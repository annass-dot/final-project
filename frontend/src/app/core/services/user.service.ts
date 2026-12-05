import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Paginated } from '../models/api-response.model';
import { Car } from '../models/car.model';
import { User, UserRole } from '../models/user.model';

export const toParams = (params: Record<string, string | number | boolean | undefined | null>) => {
  let httpParams = new HttpParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') httpParams = httpParams.set(k, String(v));
  });
  return httpParams;
};

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/users`;

  getMe(): Observable<ApiResponse<User>> {
    return this.http.get<ApiResponse<User>>(`${this.apiUrl}/me`);
  }

  updateMe(formData: FormData): Observable<ApiResponse<User>> {
    return this.http.patch<ApiResponse<User>>(`${this.apiUrl}/me`, formData);
  }

  getFavorites(): Observable<ApiResponse<Car[]>> {
    return this.http.get<ApiResponse<Car[]>>(`${this.apiUrl}/favorites`);
  }

  addFavorite(carId: string): Observable<ApiResponse<string[]>> {
    return this.http.post<ApiResponse<string[]>>(`${this.apiUrl}/favorites`, { carId });
  }

  removeFavorite(carId: string): Observable<ApiResponse<string[]>> {
    return this.http.delete<ApiResponse<string[]>>(`${this.apiUrl}/favorites/${carId}`);
  }

  getAllUsers(
    params: { page?: number; limit?: number; q?: string; role?: string } = {}
  ): Observable<ApiResponse<Paginated<'users', User>>> {
    return this.http.get<ApiResponse<Paginated<'users', User>>>(this.apiUrl, { params: toParams(params) });
  }

  updateRole(id: string, role: UserRole): Observable<ApiResponse<User>> {
    return this.http.patch<ApiResponse<User>>(`${this.apiUrl}/${id}/role`, { role });
  }

  setActive(id: string, isActive: boolean): Observable<ApiResponse<User>> {
    return this.http.patch<ApiResponse<User>>(`${this.apiUrl}/${id}/active`, { isActive });
  }

  deleteUser(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/${id}`);
  }
}
