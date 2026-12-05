import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Paginated } from '../models/api-response.model';
import { Conversation, Message } from '../models/social.model';
import { SocketService } from './socket.service';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private http = inject(HttpClient);
  private socket = inject(SocketService);
  private readonly apiUrl = `${environment.apiUrl}/conversations`;

  start(carId: string): Observable<ApiResponse<Conversation>> {
    return this.http.post<ApiResponse<Conversation>>(this.apiUrl, { carId });
  }

  list(): Observable<ApiResponse<Conversation[]>> {
    return this.http.get<ApiResponse<Conversation[]>>(this.apiUrl);
  }

  messages(id: string, page = 1): Observable<ApiResponse<Paginated<'messages', Message>>> {
    return this.http.get<ApiResponse<Paginated<'messages', Message>>>(`${this.apiUrl}/${id}/messages`, {
      params: { page, limit: 50 },
    });
  }

  send(id: string, body: string): Observable<ApiResponse<Message>> {
    return this.http.post<ApiResponse<Message>>(`${this.apiUrl}/${id}/messages`, { body });
  }

  join(id: string): void {
    this.socket.emit('conversation:join', id);
  }

  leave(id: string): void {
    this.socket.emit('conversation:leave', id);
  }

  typing(conversationId: string, isTyping: boolean): void {
    this.socket.emit('typing', { conversationId, isTyping });
  }

  onMessage(): Observable<Message> {
    return this.socket.on<Message>('message:new');
  }

  onTyping(): Observable<{ conversationId: string; userId: string; isTyping: boolean }> {
    return this.socket.on('typing');
  }
}
