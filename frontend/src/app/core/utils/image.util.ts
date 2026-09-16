import { environment } from '../../../environments/environment';

export function carImageUrl(filename: string | undefined | null): string | null {
  if (!filename) return null;
  return `${environment.assetsUrl}/cars/${filename}`;
}

export function userImageUrl(filename: string | undefined | null): string | null {
  if (!filename || filename === 'default-user.webp') return null;
  return `${environment.assetsUrl}/users/${filename}`;
}
