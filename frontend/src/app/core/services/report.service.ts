import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Report, ReportStatus } from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly apiUrl = `${environment.apiUrl}/reports`;

  constructor(private http: HttpClient) {}

  createReport(car: string, reason: string): Observable<ApiResponse<Report>> {
    return this.http.post<ApiResponse<Report>>(this.apiUrl, { car, reason });
  }

  getAllReports(status?: ReportStatus): Observable<ApiResponse<Report[]>> {
    const url = status ? `${this.apiUrl}?status=${status}` : this.apiUrl;
    return this.http.get<ApiResponse<Report[]>>(url);
  }

  updateStatus(id: string, status: ReportStatus): Observable<ApiResponse<Report>> {
    return this.http.patch<ApiResponse<Report>>(`${this.apiUrl}/${id}`, { status });
  }

  deleteReport(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/${id}`);
  }
}
