"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  User,
  Lock,
  Loader2,
  ImagePlus,
  Trash2,
  CheckCircle2,
  Scale,
} from "lucide-react";
import { apiFetch, ApiError, uploadImage } from "@/lib/api";
import {
  TIME_SLOTS,
  formatDate,
  formatDateTime,
  getAreaLabel,
  type CollectionRequestRecord,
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

const scheduleSchema = z.object({
  scheduledDate: z.string().min(1, "Select a pickup date"),
  scheduledTimeSlot: z.string().min(1, "Select a time slot"),
});

export default function OperatorRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id;

  const [record, setRecord] = React.useState<CollectionRequestRecord | null>(
    null
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Schedule form state
  const [scheduledDate, setScheduledDate] = React.useState("");
  const [scheduledTimeSlot, setScheduledTimeSlot] = React.useState<string>(
    TIME_SLOTS[0]
  );
  const [scheduleError, setScheduleError] = React.useState<string | null>(null);
  const [isScheduling, setIsScheduling] = React.useState(false);

  // Collection form state
  const [weights, setWeights] = React.useState<Record<string, string>>({});
  const [collectionProofImage, setCollectionProofImage] = React.useState("");
  const [collectionNotes, setCollectionNotes] = React.useState("");
  const [isUploadingProof, setIsUploadingProof] = React.useState(false);
  const [collectErrors, setCollectErrors] = React.useState<Record<string, string>>({});
  const [isCollecting, setIsCollecting] = React.useState(false);

  const fetchDetail = React.useCallback(async () => {
    if (!requestId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CollectionRequestRecord>(
        `/operator/requests/${requestId}`
      );
      const data = res.data;
      setRecord(data);

      const prefDate = data.scheduledDate ?? data.preferredDate;
      if (prefDate) {
        setScheduledDate(new Date(prefDate).toISOString().split("T")[0]);
      }
      setScheduledTimeSlot(
        data.scheduledTimeSlot || data.preferredTimeSlot || TIME_SLOTS[0]
      );

      const initialWeights: Record<string, string> = {};
      for (const item of data.items) {
        initialWeights[item._id] =
          item.actualWeight > 0
            ? String(item.actualWeight)
            : String(item.estimatedWeight);
      }
      setWeights(initialWeights);
      setCollectionProofImage(data.collectionProofImage ?? "");
      setCollectionNotes(data.collectionNotes ?? "");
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

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;
    setScheduleError(null);

    const parsed = scheduleSchema.safeParse({
      scheduledDate,
      scheduledTimeSlot,
    });
    if (!parsed.success) {
      setScheduleError(
        parsed.error.issues[0]?.message ?? "Please complete schedule fields"
      );
      return;
    }

    setIsScheduling(true);
    try {
      const res = await apiFetch(
        `/operator/requests/${record._id}/schedule`,
        {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        }
      );
      toast.success(res.message ?? "Pickup schedule confirmed");
      await fetchDetail();
    } catch (err) {
      setScheduleError(
        err instanceof ApiError ? err.message : "Failed to save schedule"
      );
    } finally {
      setIsScheduling(false);
    }
  };

  const handleProofUpload = async (file: File) => {
    setIsUploadingProof(true);
    try {
      const uploaded = await uploadImage(file, "proofs");
      setCollectionProofImage(uploaded.url);
      toast.success("Collection proof image uploaded");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Proof image upload failed"
      );
    } finally {
      setIsUploadingProof(false);
    }
  };

  const handleCollectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;

    const errs: Record<string, string> = {};
    const payloadItems: { itemId: string; actualWeight: number }[] = [];

    for (const item of record.items) {
      const raw = weights[item._id] ?? "";
      const num = Number(raw);
      if (!Number.isFinite(num) || num <= 0) {
        errs[item._id] = "Enter an actual weight greater than 0 kg";
      } else if (num > 10000) {
        errs[item._id] = "Weight must be 10,000 kg or less";
      } else {
        payloadItems.push({ itemId: item._id, actualWeight: num });
      }
    }

    if (Object.keys(errs).length > 0) {
      setCollectErrors(errs);
      return;
    }

    setCollectErrors({});
    setIsCollecting(true);
    try {
      const res = await apiFetch(
        `/operator/requests/${record._id}/collect`,
        {
          method: "PATCH",
          body: JSON.stringify({
            items: payloadItems,
            collectionProofImage: collectionProofImage || undefined,
            collectionNotes: collectionNotes.trim() || undefined,
          }),
        }
      );
      toast.success(
        res.message ?? "Collection recorded and awaiting customer payment"
      );
      await fetchDetail();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to submit collection"
      );
    } finally {
      setIsCollecting(false);
    }
  };

  const previewFinalFee = React.useMemo(() => {
    if (!record) return 0;
    return record.items.reduce((sum, item) => {
      const w = Number(weights[item._id]);
      if (!Number.isFinite(w) || w <= 0) return sum;
      return sum + w * item.unitPrice;
    }, 0);
  }, [record, weights]);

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
          render={<Link href="/operator/requests" />}
        >
          <ArrowLeft className="size-4" />
          Back to Assigned Pickups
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

  const canSchedule =
    record.requestStatus === "APPROVED" || record.requestStatus === "SCHEDULED";
  const canCollect = record.requestStatus === "SCHEDULED";

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2"
          render={<Link href="/operator/requests" />}
        >
          <ArrowLeft className="size-4" />
          Back to Assigned Pickups
        </Button>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-2xl font-semibold tracking-tight">
            {record.requestNumber}
          </h1>
          <RequestStatusBadge status={record.requestStatus} />
          <PaymentStatusBadge status={record.paymentStatus} />
        </div>
        <p className="text-xs text-muted-foreground">
          Assigned EcoCycle pickup · created {formatDateTime(record.createdAt)}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Workflow Status</CardTitle>
        </CardHeader>
        <CardContent>
          <RequestTimeline
            status={record.requestStatus}
            rejectionReason={record.rejectionReason}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <User className="size-4 text-primary" />
              Customer Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-semibold">
              {record.customer?.name || "Customer"}
            </p>
            <p className="text-muted-foreground">
              {record.customer?.phone || "No phone listed"}
            </p>
            <p className="text-xs text-muted-foreground">
              {record.customer?.email}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MapPin className="size-4 text-primary" />
              Pickup Location & Notes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-semibold">{getAreaLabel(record.areaId)}</p>
            <p className="text-muted-foreground">{record.pickupAddress}</p>
            {record.instructions && (
              <p className="pt-1 text-xs text-muted-foreground">
                Customer note: {record.instructions}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Step A: Confirm / Update Pickup Schedule */}
      {canSchedule && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="size-4 text-primary" />
              {record.requestStatus === "SCHEDULED"
                ? "Update Pickup Schedule"
                : "Confirm Pickup Schedule"}
            </CardTitle>
            <CardDescription>
              Customer preferred {formatDate(record.preferredDate)} (
              {record.preferredTimeSlot}).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleScheduleSubmit}
              className="grid gap-4 sm:grid-cols-3 sm:items-end"
            >
              <div className="space-y-1.5">
                <Label htmlFor="schedule-date">Scheduled date</Label>
                <Input
                  id="schedule-date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Time slot</Label>
                <Select
                  value={scheduledTimeSlot}
                  onValueChange={(value) =>
                    setScheduledTimeSlot(value ?? TIME_SLOTS[0])
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose slot" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_SLOTS.map((slot) => (
                      <SelectItem key={slot} value={slot}>
                        {slot}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button type="submit" disabled={isScheduling}>
                {isScheduling ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-4" />
                )}
                {record.requestStatus === "SCHEDULED"
                  ? "Update Schedule"
                  : "Confirm Schedule"}
              </Button>
            </form>
            {scheduleError && (
              <p className="mt-2 text-xs text-destructive">{scheduleError}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step B: Record Actual Weights & Collection Proof */}
      {canCollect ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Scale className="size-4 text-primary" />
              Record Actual Weights & Collection Proof
            </CardTitle>
            <CardDescription className="flex items-center gap-1.5">
              <Lock className="size-3.5 shrink-0" />
              Unit prices are locked by EcoCycle. Submitting calculates the
              final fee on the server and moves this request to Awaiting
              Payment.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCollectSubmit} className="space-y-5">
              <div className="space-y-3">
                {record.items.map((item) => {
                  const weightNum = Number(weights[item._id]);
                  const previewLine =
                    Number.isFinite(weightNum) && weightNum > 0
                      ? weightNum * item.unitPrice
                      : 0;
                  return (
                    <div
                      key={item._id}
                      className="grid gap-3 rounded-lg border bg-muted/15 p-3.5 sm:grid-cols-[1fr_140px_120px] sm:items-center"
                    >
                      <div>
                        <p className="font-semibold">{item.categoryName}</p>
                        <p className="text-xs text-muted-foreground">
                          Est. {item.estimatedWeight.toFixed(2)} kg · Locked
                          price:{" "}
                          <span className="font-mono font-medium text-foreground">
                            ৳{item.unitPrice.toFixed(2)}/kg
                          </span>
                        </p>
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor={`actual-${item._id}`}
                          className="text-xs"
                        >
                          Actual kg *
                        </Label>
                        <Input
                          id={`actual-${item._id}`}
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={weights[item._id] ?? ""}
                          onChange={(e) =>
                            setWeights((prev) => ({
                              ...prev,
                              [item._id]: e.target.value,
                            }))
                          }
                          aria-invalid={Boolean(collectErrors[item._id])}
                        />
                        {collectErrors[item._id] && (
                          <p className="text-[11px] text-destructive">
                            {collectErrors[item._id]}
                          </p>
                        )}
                      </div>
                      <div className="sm:text-right">
                        <p className="text-[11px] text-muted-foreground">
                          Line subtotal
                        </p>
                        <p className="font-mono text-sm font-semibold tabular-nums">
                          ৳{previewLine.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Collection proof photo (optional)</Label>
                  {collectionProofImage ? (
                    <div className="relative overflow-hidden rounded-lg border">
                      <img
                        src={collectionProofImage}
                        alt="Collection proof"
                        className="h-36 w-full object-cover"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute right-2 bottom-2"
                        onClick={() => setCollectionProofImage("")}
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <label className="flex h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-input bg-muted/15 text-center text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
                      {isUploadingProof ? (
                        <>
                          <Loader2 className="size-5 animate-spin text-primary" />
                          <span>Uploading proof...</span>
                        </>
                      ) : (
                        <>
                          <ImagePlus className="size-5 text-primary" />
                          <span>Upload collection photo (max 5MB)</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={isUploadingProof}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) handleProofUpload(file);
                        }}
                      />
                    </label>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="collection-notes">
                    Collection notes (optional)
                  </Label>
                  <Textarea
                    id="collection-notes"
                    rows={4}
                    placeholder="Record condition, weighing notes, or pickup remarks."
                    value={collectionNotes}
                    onChange={(e) => setCollectionNotes(e.target.value)}
                  />
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Estimated final fee (recalculated securely on server)
                  </p>
                  <p className="font-mono text-xl font-semibold text-primary tabular-nums">
                    ৳{previewFinalFee.toFixed(2)}
                  </p>
                </div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={isCollecting || isUploadingProof}
                >
                  {isCollecting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-4" />
                  )}
                  Submit Collection & Bill Customer
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Items Summary</CardTitle>
            <CardDescription>
              Locked unit prices and recorded collection weights.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {record.items.map((item) => (
              <div
                key={item._id}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div>
                  <p className="font-medium">{item.categoryName}</p>
                  <p className="text-xs text-muted-foreground">
                    Est. {item.estimatedWeight.toFixed(2)} kg · Actual{" "}
                    {item.actualWeight > 0
                      ? `${item.actualWeight.toFixed(2)} kg`
                      : "Pending"}{" "}
                    · ৳{item.unitPrice.toFixed(2)}/kg
                  </p>
                </div>
                <span className="font-mono font-medium tabular-nums">
                  ৳
                  {(
                    (item.actualWeight > 0
                      ? item.actualWeight
                      : item.estimatedWeight) * item.unitPrice
                  ).toFixed(2)}
                </span>
              </div>
            ))}
            <div className="flex justify-between pt-2 text-base font-semibold">
              <span>Final fee</span>
              <span className="font-mono text-primary tabular-nums">
                {record.finalFee > 0
                  ? `৳${record.finalFee.toFixed(2)}`
                  : "Pending collection"}
              </span>
            </div>
            {(record.collectionProofImage || record.collectionNotes) && (
              <div className="rounded-lg border bg-muted/20 p-3.5">
                <p className="font-medium">Collection Proof & Notes</p>
                {record.collectionNotes && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {record.collectionNotes}
                  </p>
                )}
                {record.collectionProofImage && (
                  <img
                    src={record.collectionProofImage}
                    alt="Collection proof"
                    className="mt-2 max-h-56 rounded-md border object-cover"
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
