import { Component, inject, signal } from '@angular/core';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-admin-users',
  imports: [],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.css',
})
export class AdminUsers {
  private userService = inject(UserService);
  private auth = inject(AuthService);

  users = signal<User[]>([]);
  loading = signal(true);
  actingId = signal<string | null>(null);

  currentUserId = this.auth.currentUser()?._id;

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.userService.getAllUsers().subscribe({
      next: (res) => {
        this.users.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  deleteUser(user: User): void {
    if (!confirm(`Delete user "${user.firstName} ${user.lastName}"? This cannot be undone.`)) return;

    this.actingId.set(user._id);
    this.userService.deleteUser(user._id).subscribe({
      next: () => {
        this.actingId.set(null);
        this.load();
      },
      error: () => this.actingId.set(null),
    });
  }
}
