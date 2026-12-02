import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Paginated } from '../models/api-response.model';
import { Report, ReportStatus } from '../models/report.model';
import { toParams } from './user.service';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/reports`;

  createReport(car: string, reason: string): Observable<ApiResponse<Report>> {
    return this.http.post<ApiResponse<Report>>(this.apiUrl, { car, reason });
  }

  getAllReports(
    params: { status?: ReportStatus; page?: number; limit?: number } = {}
  ): Observable<ApiResponse<Paginated<'reports', Report>>> {
    return this.http.get<ApiResponse<Paginated<'reports', Report>>>(this.apiUrl, { params: toParams(params) });
  }

  updateStatus(id: string, status: ReportStatus): Observable<ApiResponse<Report>> {
    return this.http.patch<ApiResponse<Report>>(`${this.apiUrl}/${id}`, { status });
  }

  deleteReport(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/${id}`);
  }
}
