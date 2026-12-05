import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime } from 'rxjs';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { User, UserRole } from '../../../core/models/user.model';
import { Pagination } from '../../../core/models/api-response.model';
import { PaginationComponent } from '../../../shared/pagination/pagination';

@Component({
  selector: 'app-admin-users',
  imports: [ReactiveFormsModule, DatePipe, PaginationComponent],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.css',
})
export class AdminUsers {
  private userService = inject(UserService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  users = signal<User[]>([]);
  pagination = signal<Pagination>({ total: 0, page: 1, limit: 20, totalPages: 1 });
  loading = signal(true);
  actingId = signal<string | null>(null);
  roles: UserRole[] = ['user', 'moderator', 'admin'];

  currentUserId = this.auth.currentUser()?._id;

  filters = this.fb.nonNullable.group({ q: [''], role: [''] });

  constructor() {
    this.filters.valueChanges.pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load(1));
    this.load(1);
  }

  load(page = this.pagination().page): void {
    this.loading.set(true);
    const { q, role } = this.filters.getRawValue();
    this.userService.getAllUsers({ page, limit: this.pagination().limit, q: q.trim(), role }).subscribe({
      next: (res) => {
        this.users.set(res.data.users);
        this.pagination.set(res.data.pagination);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private act(user: User, request: ReturnType<UserService['updateRole']>, message: string): void {
    this.actingId.set(user._id);
    request.subscribe({
      next: () => {
        this.actingId.set(null);
        this.toast.success(message);
        this.load();
      },
      error: () => {
        this.actingId.set(null);
        this.load();
      },
    });
  }

  changeRole(user: User, role: string): void {
    if (role === user.role) return;
    if (!confirm(`Change ${user.firstName}'s role from ${user.role} to ${role}?`)) {
      this.load();
      return;
    }
    this.act(user, this.userService.updateRole(user._id, role as UserRole), `${user.firstName} is now ${role}.`);
  }

  toggleActive(user: User): void {
    const next = user.isActive === false;
    this.act(user, this.userService.setActive(user._id, next), next ? 'Account reactivated.' : 'Account suspended.');
  }

  deleteUser(user: User): void {
    if (!confirm(`Delete user "${user.firstName} ${user.lastName}" and all their listings? This cannot be undone.`)) return;
    this.actingId.set(user._id);
    this.userService.deleteUser(user._id).subscribe({
      next: () => {
        this.actingId.set(null);
        this.toast.success('User deleted.');
        this.load();
      },
      error: () => this.actingId.set(null),
    });
  }
}
