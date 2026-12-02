import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Paginated } from '../models/api-response.model';
import { AuditLogEntry, DashboardStats } from '../models/social.model';
import { toParams } from './user.service';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/admin`;

  getStats(): Observable<ApiResponse<DashboardStats>> {
    return this.http.get<ApiResponse<DashboardStats>>(`${this.apiUrl}/stats`);
  }

  requestPlatformReport(): Observable<ApiResponse<{ jobId: number }>> {
    return this.http.post<ApiResponse<{ jobId: number }>>(`${this.apiUrl}/reports/platform`, {});
  }

  getAuditLogs(params: { page?: number; limit?: number } = {}): Observable<ApiResponse<Paginated<'logs', AuditLogEntry>>> {
    return this.http.get<ApiResponse<Paginated<'logs', AuditLogEntry>>>(`${this.apiUrl}/audit-logs`, {
      params: toParams(params),
    });
  }
}
