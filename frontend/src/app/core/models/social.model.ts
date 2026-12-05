import { Car } from './car.model';
import { User } from './user.model';

type UserRef = Pick<User, '_id' | 'firstName' | 'lastName' | 'imageUrl'>;

export interface Conversation {
  _id: string;
  car: Pick<Car, '_id' | 'title' | 'brand' | 'model' | 'images' | 'price'>;
  buyer: UserRef;
  seller: UserRef;
  participants: string[];
  lastMessage?: { body: string; sender: string; at: string };
  unread?: number;
  updatedAt: string;
}

export interface Message {
  _id: string;
  conversation: string;
  sender: string;
  body: string;
  readBy: string[];
  createdAt: string;
}

export type NotificationType =
  | 'listing-approved'
  | 'listing-rejected'
  | 'listing-sold'
  | 'new-message'
  | 'new-review'
  | 'report-resolved'
  | 'listing-reminder'
  | 'system';

export interface AppNotification {
  _id: string;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface Review {
  _id: string;
  seller: string;
  reviewer: UserRef;
  car: { _id: string; title: string };
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface RatingSummary {
  average: number;
  count: number;
}

export interface ChartPoint {
  label: string;
  value: number;
  count?: number;
}

export interface DashboardStats {
  kpis: {
    totalUsers: number;
    newUsersToday: number;
    activeListings: number;
    pendingListings: number;
    soldListings: number;
    soldToday: number;
    pendingReports: number;
    totalViews: number;
    totalSaves: number;
    inventoryValue: number;
  };
  listingsByStatus: ChartPoint[];
  listingsByBrand: ChartPoint[];
  listingsByCity: ChartPoint[];
  avgPriceByCategory: ChartPoint[];
  listingsPerMonth: { month: string; listed: number; sold: number }[];
  usersByRole: ChartPoint[];
}

export interface AuditLogEntry {
  _id: string;
  actor: Pick<User, '_id' | 'firstName' | 'lastName' | 'role'> | null;
  action: string;
  targetType: string;
  targetId: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}
