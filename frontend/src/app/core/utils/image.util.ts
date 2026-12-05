import { environment } from '../../../environments/environment';

/** Images are either absolute Cloudinary URLs or legacy filenames served by the API. */
const resolve = (value: string, folder: 'cars' | 'users'): string =>
  /^https?:\/\//.test(value) ? value : `${environment.assetsUrl}/${folder}/${value}`;

export function carImageUrl(filename: string | undefined | null): string | null {
  if (!filename) return null;
  return resolve(filename, 'cars');
}

export function userImageUrl(filename: string | undefined | null): string | null {
  if (!filename || filename === 'default-user.webp') return null;
  return resolve(filename, 'users');
}
