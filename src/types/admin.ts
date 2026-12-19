export interface WasteCategory {
  _id: string;
  name: string;
  description: string;
  image: string;
  acceptedExamples: string[];
  pricePerKg: number;
  isActive: boolean;
  requestCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceArea {
  _id: string;
  name: string;
  city: string;
  description?: string;
  isActive: boolean;
  requestCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RecyclingCenter {
  _id: string;
  name: string;
  address?: string;
  isActive: boolean;
  requestCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OperatorStats {
  totalAssigned: number;
  activeAssigned: number;
  completedCount: number;
  totalCollectedWeight: number;
}

export interface Operator {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  isActive: boolean;
  image: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  stats: OperatorStats;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: PaginationMeta;
  deleted?: boolean;
  deactivated?: boolean;
}

export interface UploadedImage {
  url: string;
  publicId: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
}
