export type UserRole = 'user' | 'moderator' | 'admin';

export const STAFF_ROLES: UserRole[] = ['moderator', 'admin'];

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  isActive?: boolean;
  phone?: string;
  imageUrl?: string;
  favoriteCars?: string[];
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthPayload {
  accessToken: string;
  user: User;
}
