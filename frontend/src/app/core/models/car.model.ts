import { User } from './user.model';

export type CarStatus = 'pending' | 'active' | 'sold' | 'rejected';
export type CarCondition = 'new' | 'used' | 'certified-pre-owned';
export type FuelType = 'petrol' | 'diesel' | 'electric' | 'hybrid';
export type Transmission = 'automatic' | 'manual';
export type CarCategory =
  | 'sedan'
  | 'suv'
  | 'truck'
  | 'coupe'
  | 'convertible'
  | 'hatchback'
  | 'motorcycle';

export const CITIES = [
  'Cairo',
  'Giza',
  'Alexandria',
  'Mansoura',
  'Tanta',
  'Ismailia',
  'Hurghada',
  'Luxor',
  'Aswan',
  'Other',
];

export interface Car {
  _id: string;
  title: string;
  owner: string | User;
  brand: string;
  model: string;
  year: number;
  category?: CarCategory;
  condition: CarCondition;
  fuelType?: FuelType;
  transmission?: Transmission;
  mileage?: number;
  description?: string;
  price: number;
  color?: string;
  city: string;
  status: CarStatus;
  rejectionReason?: string;
  soldAt?: string;
  sellerRating?: { average: number; count: number };
  rating?: number;
  views: number;
  inquiries: number;
  images: string[];
  createdAt?: string;
  updatedAt?: string;
}
