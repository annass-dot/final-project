export type UserRole = 'user' | 'admin';

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  phone?: string;
  imageUrl?: string;
  favoriteCars?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthPayload {
  token: string;
  user: User;
}
