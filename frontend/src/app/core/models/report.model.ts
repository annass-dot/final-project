import { User } from './user.model';
import { Car } from './car.model';

export type ReportStatus = 'pending' | 'resolved';

export interface Report {
  _id: string;
  car: string | Pick<Car, '_id' | 'title' | 'brand' | 'model' | 'status'> | null;
  reportedBy: string | Pick<User, '_id' | 'firstName' | 'lastName' | 'email'>;
  reason: string;
  status: ReportStatus;
  createdAt?: string;
  updatedAt?: string;
}
