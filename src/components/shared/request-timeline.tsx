import { Check, XCircle, Ban } from "lucide-react";
import { cn } from "cn";
import type { RequestStatus } from "@/types/requests";

const STEPS: { key: RequestStatus; label: string }[] = [
  { key: "REQUESTED", label: "Requested" },
  { key: "APPROVED", label: "Approved" },
  { key: "SCHEDULED", label: "Scheduled" },
  { key: "AWAITING_PAYMENT", label: "Collected & Billed" },
  { key: "PAID", label: "Paid" },
  { key: "COMPLETED", label: "Completed" },
];

const STATUS_INDEX: Partial<Record<RequestStatus, number>> = {
  REQUESTED: 0,
  APPROVED: 1,
  SCHEDULED: 2,
  COLLECTED: 3,
  AWAITING_PAYMENT: 3,
  PAID: 4,
  COMPLETED: 5,
};

export function RequestTimeline({
  status,
  rejectionReason,
}: {
  status: RequestStatus;
  rejectionReason?: string;
}) {
  if (status === "REJECTED" || status === "CANCELLED") {
    const isRejected = status === "REJECTED";
    return (
      <div
        className={cn(
          "flex items-start gap-3 rounded-lg border p-4",
          isRejected
            ? "border-rose-200 bg-rose-50/70 text-rose-900"
            : "border-border bg-muted/40 text-foreground"
        )}
      >
        {isRejected ? (
          <XCircle className="mt-0.5 size-5 shrink-0 text-rose-600" />
        ) : (
          <Ban className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        )}
        <div>
          <p className="text-sm font-semibold">
            {isRejected ? "Request Rejected" : "Request Cancelled"}
          </p>
          <p className="mt-0.5 text-xs opacity-85">
            {isRejected
              ? rejectionReason || "This pickup request was rejected by EcoCycle admin."
              : "This pickup request was cancelled before collection."}
          </p>
        </div>
      </div>
    );
  }

  const currentIdx = STATUS_INDEX[status] ?? 0;

  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {STEPS.map((step, index) => {
        const completed = index < currentIdx || status === "COMPLETED";
        const current = index === currentIdx && status !== "COMPLETED";
        return (
          <li key={step.key} className="flex flex-col items-center gap-2 text-center">
            <div className="flex w-full items-center">
              <div
                className={cn(
                  "h-0.5 flex-1",
                  index === 0 ? "bg-transparent" : index <= currentIdx ? "bg-primary" : "bg-border"
                )}
              />
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                  completed
                    ? "border-primary bg-primary text-primary-foreground"
                    : current
                      ? "border-primary bg-primary/10 text-primary ring-3 ring-primary/15"
                      : "border-border bg-background text-muted-foreground"
                )}
              >
                {completed ? <Check className="size-3.5" /> : index + 1}
              </div>
              <div
                className={cn(
                  "h-0.5 flex-1",
                  index === STEPS.length - 1
                    ? "bg-transparent"
                    : index < currentIdx
                      ? "bg-primary"
                      : "bg-border"
                )}
              />
            </div>
            <span
              className={cn(
                "text-xs font-medium",
                completed || current ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
