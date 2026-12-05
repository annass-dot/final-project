export interface ApiResponse<T> {
  status: 'success' | 'fail' | 'error';
  message: string;
  data: T;
  errors?: { field: string; message: string }[];
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedCars<T> {
  cars: T[];
  pagination: Pagination;
}

export type Paginated<K extends string, T> = { [P in K]: T[] } & { pagination: Pagination };
