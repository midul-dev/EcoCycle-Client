export const REQUEST_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "UNPAID",
  "PENDING",
  "PAID",
  "FAILED",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const TIME_SLOTS = [
  "08:00 AM - 10:00 AM",
  "10:00 AM - 12:00 PM",
  "12:00 PM - 02:00 PM",
  "02:00 PM - 04:00 PM",
  "04:00 PM - 06:00 PM",
] as const;

export interface RequestUserSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  isActive: boolean;
}

export interface RequestAreaSummary {
  _id: string;
  name: string;
  city: string;
}

export interface RequestItemRecord {
  _id: string;
  categoryId: string;
  categoryName: string;
  unitPrice: number;
  estimatedWeight: number;
  description?: string;
  wasteImage?: string;
  actualWeight: number;
  recycling: {
    recyclableWeight: number;
    nonRecyclableWeight: number;
    recyclingCenterId?: string;
    notes?: string;
    status: "PENDING" | "PROCESSED";
  };
}

export interface CollectionRequestRecord {
  _id: string;
  requestNumber: string;
  customerId: string;
  operatorId: string | null;
  areaId: RequestAreaSummary | string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions?: string;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  collectedAt?: string;
  collectionProofImage?: string;
  collectionNotes?: string;
  items: RequestItemRecord[];
  estimatedFee: number;
  finalFee: number;
  requestStatus: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  customer?: RequestUserSummary | null;
  operator?: RequestUserSummary | null;
}

export function getAreaLabel(
  area: RequestAreaSummary | string | null | undefined
): string {
  if (!area) return "Unknown area";
  if (typeof area === "string") return area;
  return `${area.name}, ${area.city}`;
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
