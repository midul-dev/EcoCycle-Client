import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import type { PaymentStatus, RequestStatus } from "@/types/requests";

const REQUEST_STATUS_STYLES: Record<
  RequestStatus,
  { label: string; className: string }
> = {
  REQUESTED: {
    label: "Requested",
    className: "border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200",
  },
  APPROVED: {
    label: "Approved",
    className: "border-sky-200 bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200",
  },
  SCHEDULED: {
    label: "Scheduled",
    className: "border-indigo-200 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200",
  },
  COLLECTED: {
    label: "Collected",
    className: "border-teal-200 bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-200",
  },
  AWAITING_PAYMENT: {
    label: "Awaiting Payment",
    className: "border-orange-200 bg-orange-50 text-orange-800 dark:bg-orange-950/50 dark:text-orange-200",
  },
  PAID: {
    label: "Paid",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
  },
  COMPLETED: {
    label: "Completed",
    className: "border-emerald-300 bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-100",
  },
  REJECTED: {
    label: "Rejected",
    className: "border-rose-200 bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "border-border bg-muted text-muted-foreground",
  },
};

const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  UNPAID: {
    label: "Unpaid",
    className: "border-border bg-muted/70 text-muted-foreground",
  },
  PENDING: {
    label: "Pending",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  PAID: {
    label: "Paid",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  FAILED: {
    label: "Failed",
    className: "border-rose-200 bg-rose-50 text-rose-800",
  },
};

export function RequestStatusBadge({
  status,
  className,
}: {
  status: RequestStatus;
  className?: string;
}) {
  const style = REQUEST_STATUS_STYLES[status] ?? {
    label: status,
    className: "border-border bg-muted text-foreground",
  };
  return (
    <Badge
      variant="outline"
      className={cn("font-medium whitespace-nowrap", style.className, className)}
    >
      {style.label}
    </Badge>
  );
}

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const style = PAYMENT_STATUS_STYLES[status] ?? {
    label: status,
    className: "border-border bg-muted text-foreground",
  };
  return (
    <Badge
      variant="outline"
      className={cn("font-medium whitespace-nowrap", style.className, className)}
    >
      {style.label}
    </Badge>
  );
}
