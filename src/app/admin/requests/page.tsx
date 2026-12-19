"use client";

import * as React from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  Search,
  RefreshCw,
  ClipboardList,
  CheckCircle2,
  XCircle,
  UserCog,
  Eye,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { Operator, PaginationMeta } from "@/types/admin";
import {
  PAYMENT_STATUSES,
  REQUEST_STATUSES,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const rejectSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(3, "Please provide a reason (at least 3 characters)")
    .max(500),
});

const operatorSchema = z.object({
  operatorId: z.string().min(1, "Please select an active operator"),
});

const BEFORE_COLLECTED_STATUSES = new Set<RequestStatus>([
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
]);

const REASSIGNABLE_STATUSES = new Set<RequestStatus>(["APPROVED", "SCHEDULED"]);

export default function AdminRequestsPage() {
  const [requests, setRequests] = React.useState<CollectionRequestRecord[]>([]);
  const [operators, setOperators] = React.useState<Operator[]>([]);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [requestStatusFilter, setRequestStatusFilter] = React.useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [detailTarget, setDetailTarget] =
    React.useState<CollectionRequestRecord | null>(null);
  const [approveTarget, setApproveTarget] =
    React.useState<CollectionRequestRecord | null>(null);
  const [reassignTarget, setReassignTarget] =
    React.useState<CollectionRequestRecord | null>(null);
  const [rejectTarget, setRejectTarget] =
    React.useState<CollectionRequestRecord | null>(null);

  const [selectedOperatorId, setSelectedOperatorId] = React.useState("");
  const [rejectionReason, setRejectionReason] = React.useState("");
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRequests = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        sort: "newest",
      });
      if (search) params.set("search", search);
      if (requestStatusFilter !== "all") {
        params.set("requestStatus", requestStatusFilter);
      }
      if (paymentStatusFilter !== "all") {
        params.set("paymentStatus", paymentStatusFilter);
      }

      const res = await apiFetch<CollectionRequestRecord[]>(
        `/admin/requests?${params.toString()}`
      );
      setRequests(res.data ?? []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load requests"
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, search, requestStatusFilter, paymentStatusFilter]);

  const fetchActiveOperators = React.useCallback(async () => {
    try {
      const res = await apiFetch<Operator[]>("/admin/operators?status=active");
      setOperators(res.data ?? []);
    } catch {
      // Keep UI usable; surfaced when opening assign modals
    }
  }, []);

  React.useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  React.useEffect(() => {
    fetchActiveOperators();
  }, [fetchActiveOperators]);

  const openApprove = (request: CollectionRequestRecord) => {
    setSelectedOperatorId("");
    setModalError(null);
    setApproveTarget(request);
  };

  const openReassign = (request: CollectionRequestRecord) => {
    setSelectedOperatorId("");
    setModalError(null);
    setReassignTarget(request);
  };

  const openReject = (request: CollectionRequestRecord) => {
    setRejectionReason("");
    setModalError(null);
    setRejectTarget(request);
  };

  const handleApproveSubmit = async () => {
    if (!approveTarget) return;
    const parsed = operatorSchema.safeParse({ operatorId: selectedOperatorId });
    if (!parsed.success) {
      setModalError(parsed.error.issues[0]?.message ?? "Select an operator");
      return;
    }

    setIsSubmitting(true);
    setModalError(null);
    try {
      const res = await apiFetch(
        `/admin/requests/${approveTarget._id}/approve`,
        {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        }
      );
      toast.success(res.message ?? "Request approved");
      setApproveTarget(null);
      await fetchRequests();
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : "Failed to approve request"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReassignSubmit = async () => {
    if (!reassignTarget) return;
    const parsed = operatorSchema.safeParse({ operatorId: selectedOperatorId });
    if (!parsed.success) {
      setModalError(parsed.error.issues[0]?.message ?? "Select an operator");
      return;
    }

    setIsSubmitting(true);
    setModalError(null);
    try {
      const res = await apiFetch(
        `/admin/requests/${reassignTarget._id}/reassign`,
        {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        }
      );
      toast.success(res.message ?? "Operator reassigned");
      setReassignTarget(null);
      await fetchRequests();
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : "Failed to reassign operator"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectTarget) return;
    const parsed = rejectSchema.safeParse({ rejectionReason });
    if (!parsed.success) {
      setModalError(parsed.error.issues[0]?.message ?? "Provide a reason");
      return;
    }

    setIsSubmitting(true);
    setModalError(null);
    try {
      const res = await apiFetch(
        `/admin/requests/${rejectTarget._id}/reject`,
        {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        }
      );
      toast.success(res.message ?? "Request rejected");
      setRejectTarget(null);
      await fetchRequests();
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : "Failed to reject request"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const reassignOptions = React.useMemo(() => {
    if (!reassignTarget) return operators;
    return operators.filter((op) => op.id !== reassignTarget.operatorId);
  }, [operators, reassignTarget]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Collection Requests
          </h1>
          <p className="text-sm text-muted-foreground">
            Review incoming EcoCycle pickup requests, assign operators, or
            reject before collection.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            fetchRequests();
            fetchActiveOperators();
          }}
        >
          <RefreshCw className="size-3.5" />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader className="gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-base">All Pickup Requests</CardTitle>
            <CardDescription>
              {pagination.total} total request
              {pagination.total === 1 ? "" : "s"} · requestStatus and
              paymentStatus are tracked independently.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search ECO-... or customer"
                className="w-full pl-8 sm:w-56"
              />
            </div>

            <Select
              value={requestStatusFilter}
              onValueChange={(value) => {
                setRequestStatusFilter(value ?? "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Request status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All request statuses</SelectItem>
                {REQUEST_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={paymentStatusFilter}
              onValueChange={(value) => {
                setPaymentStatusFilter(value ?? "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Payment status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payments</SelectItem>
                {PAYMENT_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center">
              <p className="text-sm font-medium text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={fetchRequests}
              >
                Try again
              </Button>
            </div>
          ) : requests.length === 0 ? (
            <div className="rounded-lg border border-dashed py-12 text-center">
              <ClipboardList className="mx-auto mb-2 size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">No matching requests</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try adjusting your search or filters.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Request #</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Area</TableHead>
                      <TableHead>Operator</TableHead>
                      <TableHead className="text-right">Fee</TableHead>
                      <TableHead>Request Status</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => {
                      const canApprove = request.requestStatus === "REQUESTED";
                      const canReject = BEFORE_COLLECTED_STATUSES.has(
                        request.requestStatus
                      );
                      const canReassign = REASSIGNABLE_STATUSES.has(
                        request.requestStatus
                      );

                      return (
                        <TableRow key={request._id}>
                          <TableCell>
                            <div>
                              <p className="font-mono text-xs font-semibold">
                                {request.requestNumber}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatDate(request.preferredDate)}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {request.customer?.name || "Unknown"}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {request.customer?.phone ||
                                  request.customer?.email ||
                                  "—"}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">
                            {getAreaLabel(request.areaId)}
                          </TableCell>
                          <TableCell className="text-sm">
                            {request.operator?.name ? (
                              <span className="font-medium">
                                {request.operator.name}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Unassigned
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs tabular-nums">
                            {request.finalFee > 0 ? (
                              <span className="font-semibold">
                                ৳{request.finalFee.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">
                                ~৳{request.estimatedFee.toFixed(2)}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <RequestStatusBadge status={request.requestStatus} />
                          </TableCell>
                          <TableCell>
                            <PaymentStatusBadge status={request.paymentStatus} />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="View details"
                                onClick={() => setDetailTarget(request)}
                              >
                                <Eye className="size-4" />
                              </Button>
                              {canApprove && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-primary"
                                  onClick={() => openApprove(request)}
                                >
                                  <CheckCircle2 className="size-3.5" />
                                  Approve
                                </Button>
                              )}
                              {canReassign && (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  title="Reassign operator"
                                  onClick={() => openReassign(request)}
                                >
                                  <UserCog className="size-4" />
                                </Button>
                              )}
                              {canReject && (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  title="Reject request"
                                  onClick={() => openReject(request)}
                                >
                                  <XCircle className="size-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
                  <span>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="size-4" />
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Approve + Assign Operator Modal */}
      <Dialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => {
          if (!open) setApproveTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Approve & Assign Operator</DialogTitle>
            <DialogDescription>
              Approve{" "}
              <strong className="font-mono">
                {approveTarget?.requestNumber}
              </strong>{" "}
              and assign an active EcoCycle operator.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Assign operator</Label>
              {operators.length === 0 ? (
                <p className="text-xs text-destructive">
                  No active operators available. Create one in Operators first.
                </p>
              ) : (
                <Select
                  value={selectedOperatorId}
                  onValueChange={(value) => setSelectedOperatorId(value ?? "")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose an active operator" />
                  </SelectTrigger>
                  <SelectContent>
                    {operators.map((op) => (
                      <SelectItem key={op.id} value={op.id}>
                        {op.name} ({op.stats.activeAssigned} active)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            {modalError && (
              <p className="text-xs text-destructive">{modalError}</p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setApproveTarget(null)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleApproveSubmit}
              disabled={isSubmitting || operators.length === 0}
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              Approve & Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reassign Operator Modal */}
      <Dialog
        open={Boolean(reassignTarget)}
        onOpenChange={(open) => {
          if (!open) setReassignTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign Operator</DialogTitle>
            <DialogDescription>
              Reassign{" "}
              <strong className="font-mono">
                {reassignTarget?.requestNumber}
              </strong>{" "}
              (currently assigned to{" "}
              <strong>{reassignTarget?.operator?.name ?? "Unassigned"}</strong>).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>New operator</Label>
              {reassignOptions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No other active operators available.
                </p>
              ) : (
                <Select
                  value={selectedOperatorId}
                  onValueChange={(value) => setSelectedOperatorId(value ?? "")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a different operator" />
                  </SelectTrigger>
                  <SelectContent>
                    {reassignOptions.map((op) => (
                      <SelectItem key={op.id} value={op.id}>
                        {op.name} ({op.stats.activeAssigned} active)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            {modalError && (
              <p className="text-xs text-destructive">{modalError}</p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReassignTarget(null)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReassignSubmit}
              disabled={isSubmitting || reassignOptions.length === 0}
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              Reassign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Request</DialogTitle>
            <DialogDescription>
              Provide a clear reason for rejecting{" "}
              <strong className="font-mono">
                {rejectTarget?.requestNumber}
              </strong>
              . The customer will be notified.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason">Rejection reason *</Label>
              <Textarea
                id="reject-reason"
                rows={3}
                placeholder="e.g. Outside current pickup capacity or unsupported waste type."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>
            {modalError && (
              <p className="text-xs text-destructive">{modalError}</p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRejectTarget(null)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              Reject Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Request Details Modal */}
      <Dialog
        open={Boolean(detailTarget)}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {detailTarget && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle className="font-mono">
                    {detailTarget.requestNumber}
                  </DialogTitle>
                  <RequestStatusBadge status={detailTarget.requestStatus} />
                  <PaymentStatusBadge status={detailTarget.paymentStatus} />
                </div>
                <DialogDescription>
                  Created {formatDateTime(detailTarget.createdAt)} ·{" "}
                  {getAreaLabel(detailTarget.areaId)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <RequestTimeline
                  status={detailTarget.requestStatus}
                  rejectionReason={detailTarget.rejectionReason}
                />

                <div className="grid gap-3 rounded-lg border bg-muted/20 p-3.5 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Customer</p>
                    <p className="font-medium">
                      {detailTarget.customer?.name || "Unknown"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {detailTarget.customer?.email} ·{" "}
                      {detailTarget.customer?.phone || "No phone"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Operator</p>
                    <p className="font-medium">
                      {detailTarget.operator?.name || "Unassigned"}
                    </p>
                    {detailTarget.operator && (
                      <p className="text-xs text-muted-foreground">
                        {detailTarget.operator.phone ||
                          detailTarget.operator.email}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground">
                      Pickup address
                    </p>
                    <p className="font-medium">{detailTarget.pickupAddress}</p>
                    {detailTarget.instructions && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Instructions: {detailTarget.instructions}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Preferred</p>
                    <p className="font-medium">
                      {formatDate(detailTarget.preferredDate)} ·{" "}
                      {detailTarget.preferredTimeSlot}
                    </p>
                  </div>
                  {detailTarget.scheduledDate && (
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Scheduled
                      </p>
                      <p className="font-medium text-primary">
                        {formatDate(detailTarget.scheduledDate)} ·{" "}
                        {detailTarget.scheduledTimeSlot}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-2 font-semibold">Items</p>
                  <div className="space-y-2 rounded-lg border p-3">
                    {detailTarget.items.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5">
                          {item.wasteImage && (
                            <img
                              src={item.wasteImage}
                              alt={item.categoryName}
                              className="size-9 rounded border object-cover"
                            />
                          )}
                          <div>
                            <p className="font-medium">{item.categoryName}</p>
                            <p className="text-xs text-muted-foreground">
                              Est. {item.estimatedWeight.toFixed(2)} kg
                              {item.actualWeight > 0
                                ? ` · Actual ${item.actualWeight.toFixed(2)} kg`
                                : ""}{" "}
                              · ৳{item.unitPrice.toFixed(2)}/kg
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-medium tabular-nums">
                          ৳
                          {(
                            (item.actualWeight > 0
                              ? item.actualWeight
                              : item.estimatedWeight) * item.unitPrice
                          ).toFixed(2)}
                        </span>
                      </div>
                    ))}
                    <Separator className="my-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Estimated fee</span>
                      <span className="font-mono tabular-nums">
                        ৳{detailTarget.estimatedFee.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span>Final fee</span>
                      <span className="font-mono text-primary tabular-nums">
                        {detailTarget.finalFee > 0
                          ? `৳${detailTarget.finalFee.toFixed(2)}`
                          : "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
