import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';
import { userImageUrl } from '../../core/utils/image.util';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  auth = inject(AuthService);

  saving = signal(false);
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);
  avatarPreview = signal<string | null>(null);
  private avatarFile: File | null = null;

  currentAvatarUrl = () => userImageUrl(this.auth.currentUser()?.imageUrl);

  form = this.fb.nonNullable.group({
    firstName: [this.auth.currentUser()?.firstName ?? '', Validators.required],
    lastName: [this.auth.currentUser()?.lastName ?? '', Validators.required],
    phone: [this.auth.currentUser()?.phone ?? ''],
  });

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.avatarFile = file;
    const reader = new FileReader();
    reader.onload = () => this.avatarPreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);

    const values = this.form.getRawValue();
    const formData = new FormData();
    formData.append('firstName', values.firstName);
    formData.append('lastName', values.lastName);
    formData.append('phone', values.phone ?? '');
    if (this.avatarFile) formData.append('imageUrl', this.avatarFile);

    this.userService.updateMe(formData).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.successMessage.set('Profile updated successfully.');
        this.auth.updateStoredUser(res.data);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message || 'Could not update profile.');
      },
    });
  }
}
