"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  UserCheck,
  Ban,
  CreditCard,
  Loader2,
  Image as ImageIcon,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import {
  formatDate,
  formatDateTime,
  getAreaLabel,
  type CollectionRequestRecord,
  type RequestStatus,
} from "@/types/requests";
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from "@/components/shared/status-badge";
import { RequestTimeline } from "@/components/shared/request-timeline";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const CANCELLABLE_STATUSES = new Set<RequestStatus>([
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
]);

export default function CustomerRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id;

  const [record, setRecord] = React.useState<CollectionRequestRecord | null>(
    null
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [isCancelling, setIsCancelling] = React.useState(false);
  const [isInitiatingPayment, setIsInitiatingPayment] = React.useState(false);

  const fetchDetail = React.useCallback(async () => {
    if (!requestId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CollectionRequestRecord>(
        `/requests/${requestId}`
      );
      setRecord(res.data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load request details"
      );
    } finally {
      setIsLoading(false);
    }
  }, [requestId]);

  React.useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleConfirmCancel = async () => {
    if (!record) return;
    setIsCancelling(true);
    try {
      const res = await apiFetch<CollectionRequestRecord>(
        `/requests/${record._id}/cancel`,
        { method: "PATCH" }
      );
      toast.success(res.message ?? "Request cancelled");
      setCancelOpen(false);
      await fetchDetail();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not cancel request"
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const handlePayNow = async () => {
    if (!record) return;
    setIsInitiatingPayment(true);
    try {
      const res = await apiFetch<{
        url: string;
        sessionId: string;
        transactionId: string;
      }>("/payments/init", {
        method: "POST",
        body: JSON.stringify({ requestId: record._id }),
      });

      if (!res.data?.url) {
        throw new ApiError(502, "Checkout URL was not returned by server");
      }

      window.location.href = res.data.url;
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not start payment"
      );
      setIsInitiatingPayment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/dashboard/requests" />}
        >
          <ArrowLeft className="size-4" />
          Back to My Requests
        </Button>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm font-medium text-destructive">
              {error ?? "Request not found"}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canCancel = CANCELLABLE_STATUSES.has(record.requestStatus);
  const canPay =
    record.requestStatus === "AWAITING_PAYMENT" &&
    record.paymentStatus !== "PAID" &&
    record.finalFee > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2"
            render={<Link href="/dashboard/requests" />}
          >
            <ArrowLeft className="size-4" />
            Back to My Requests
          </Button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-2xl font-semibold tracking-tight">
              {record.requestNumber}
            </h1>
            <RequestStatusBadge status={record.requestStatus} />
            <PaymentStatusBadge status={record.paymentStatus} />
          </div>
          <p className="text-xs text-muted-foreground">
            Submitted on {formatDateTime(record.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canPay && (
            <Button
              size="sm"
              onClick={handlePayNow}
              disabled={isInitiatingPayment}
            >
              {isInitiatingPayment ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CreditCard className="size-4" />
              )}
              Pay Now (৳{record.finalFee.toFixed(2)})
            </Button>
          )}
          {canCancel && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setCancelOpen(true)}
            >
              <Ban className="size-4" />
              Cancel Request
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Collection Progress</CardTitle>
          <CardDescription>
            Live EcoCycle workflow status (separate from payment status).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RequestTimeline
            status={record.requestStatus}
            rejectionReason={record.rejectionReason}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MapPin className="size-4 text-primary" />
              Pickup Location
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-semibold">{getAreaLabel(record.areaId)}</p>
            <p className="text-muted-foreground">{record.pickupAddress}</p>
            {record.instructions && (
              <p className="pt-1 text-xs text-muted-foreground">
                Note: {record.instructions}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Calendar className="size-4 text-primary" />
              Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Preferred</p>
              <p className="font-medium">
                {formatDate(record.preferredDate)} · {record.preferredTimeSlot}
              </p>
            </div>
            {record.scheduledDate && (
              <div>
                <p className="text-xs text-muted-foreground">
                  Confirmed by operator
                </p>
                <p className="font-semibold text-primary">
                  {formatDate(record.scheduledDate)} ·{" "}
                  {record.scheduledTimeSlot}
                </p>
              </div>
            )}
            {record.collectedAt && (
              <div>
                <p className="text-xs text-muted-foreground">Collected at</p>
                <p className="font-medium">
                  {formatDateTime(record.collectedAt)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <UserCheck className="size-4 text-primary" />
              Assigned Operator
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {record.operator ? (
              <>
                <p className="font-semibold">{record.operator.name}</p>
                <p className="text-xs text-muted-foreground">
                  {record.operator.phone || "No phone listed"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {record.operator.email}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">
                Waiting for admin approval & assignment.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Waste Items & Fee Breakdown</CardTitle>
          <CardDescription>
            Unit prices are locked at request creation and cannot be modified.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Est. Weight</TableHead>
                  <TableHead className="text-right">Actual Weight</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {record.items.map((item) => {
                  const hasActual = item.actualWeight > 0;
                  const amount = hasActual
                    ? item.actualWeight * item.unitPrice
                    : item.estimatedWeight * item.unitPrice;
                  return (
                    <TableRow key={item._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {item.wasteImage ? (
                            <img
                              src={item.wasteImage}
                              alt={item.categoryName}
                              className="size-10 rounded-md border object-cover"
                            />
                          ) : (
                            <div className="flex size-10 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                              <ImageIcon className="size-4" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{item.categoryName}</p>
                            {item.description && (
                              <p className="text-xs text-muted-foreground">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        ৳{item.unitPrice.toFixed(2)}/kg
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {item.estimatedWeight.toFixed(2)} kg
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {hasActual ? `${item.actualWeight.toFixed(2)} kg` : "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm font-medium tabular-nums">
                        ৳{amount.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <Separator className="my-4" />

          <div className="ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Estimated fee</span>
              <span className="font-mono tabular-nums">
                ৳{record.estimatedFee.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <span>Final fee</span>
              <span className="font-mono text-primary tabular-nums">
                {record.finalFee > 0
                  ? `৳${record.finalFee.toFixed(2)}`
                  : "Pending weighing"}
              </span>
            </div>
          </div>

          {(record.collectionProofImage || record.collectionNotes) && (
            <div className="mt-5 rounded-lg border bg-muted/20 p-4">
              <p className="text-sm font-semibold">Collection Record</p>
              {record.collectionNotes && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {record.collectionNotes}
                </p>
              )}
              {record.collectionProofImage && (
                <img
                  src={record.collectionProofImage}
                  alt="Collection proof"
                  className="mt-3 max-h-60 rounded-lg border object-cover"
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel pickup request?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel{" "}
              <strong className="font-mono">{record.requestNumber}</strong>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>
              Keep Request
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isCancelling}
              onClick={handleConfirmCancel}
            >
              {isCancelling && <Loader2 className="size-4 animate-spin" />}
              Confirm Cancel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
