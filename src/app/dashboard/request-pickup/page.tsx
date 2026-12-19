"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  MapPin,
  Package,
  Trash2,
  ClipboardCheck,
  Send,
} from "lucide-react";
import { cn } from "cn";
import { apiFetch, ApiError, uploadImage } from "@/lib/api";
import type { ServiceArea, WasteCategory } from "@/types/admin";
import { TIME_SLOTS, type CollectionRequestRecord } from "@/types/requests";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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

interface DraftItem {
  categoryId: string;
  categoryName: string;
  unitPrice: number;
  image: string;
  estimatedWeight: string;
  description: string;
  wasteImage: string;
}

const pickupInfoSchema = z.object({
  areaId: z.string().min(1, "Please select an active service area"),
  pickupAddress: z
    .string()
    .trim()
    .min(5, "Pickup address must be at least 5 characters")
    .max(400),
  preferredDate: z.string().min(1, "Please select a preferred pickup date"),
  preferredTimeSlot: z.string().min(1, "Please select a time slot"),
  instructions: z.string().trim().max(500).optional(),
});

const WIZARD_STEPS = [
  { id: 1, label: "Categories", icon: Package },
  { id: 2, label: "Weights & Photos", icon: ImagePlus },
  { id: 3, label: "Pickup Info", icon: MapPin },
  { id: 4, label: "Review & Submit", icon: ClipboardCheck },
] as const;

export default function RequestPickupPage() {
  const router = useRouter();
  const [step, setStep] = React.useState(1);

  const [categories, setCategories] = React.useState<WasteCategory[]>([]);
  const [areas, setAreas] = React.useState<ServiceArea[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [selectedItems, setSelectedItems] = React.useState<DraftItem[]>([]);
  const [uploadingCategoryId, setUploadingCategoryId] = React.useState<
    string | null
  >(null);

  const [areaId, setAreaId] = React.useState("");
  const [pickupAddress, setPickupAddress] = React.useState("");
  const [preferredDate, setPreferredDate] = React.useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  });
  const [preferredTimeSlot, setPreferredTimeSlot] = React.useState<string>(
    TIME_SLOTS[0]
  );
  const [instructions, setInstructions] = React.useState("");
  const [stepErrors, setStepErrors] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const loadCatalog = React.useCallback(async () => {
    setIsLoadingOptions(true);
    setLoadError(null);
    try {
      const [catRes, areaRes] = await Promise.all([
        apiFetch<WasteCategory[]>("/categories/active", { requireAuth: false }),
        apiFetch<ServiceArea[]>("/areas/active", { requireAuth: false }),
      ]);
      setCategories(catRes.data ?? []);
      setAreas(areaRes.data ?? []);
    } catch (err) {
      setLoadError(
        err instanceof ApiError
          ? err.message
          : "Failed to load active categories and service areas"
      );
    } finally {
      setIsLoadingOptions(false);
    }
  }, []);

  React.useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const toggleCategory = (category: WasteCategory) => {
    setSelectedItems((prev) => {
      const exists = prev.some((item) => item.categoryId === category._id);
      if (exists) {
        return prev.filter((item) => item.categoryId !== category._id);
      }
      return [
        ...prev,
        {
          categoryId: category._id,
          categoryName: category.name,
          unitPrice: category.pricePerKg,
          image: category.image,
          estimatedWeight: "1",
          description: "",
          wasteImage: "",
        },
      ];
    });
  };

  const updateDraftItem = (
    categoryId: string,
    patch: Partial<Pick<DraftItem, "estimatedWeight" | "description" | "wasteImage">>
  ) => {
    setSelectedItems((prev) =>
      prev.map((item) =>
        item.categoryId === categoryId ? { ...item, ...patch } : item
      )
    );
  };

  const handleUploadWasteImage = async (categoryId: string, file: File) => {
    setUploadingCategoryId(categoryId);
    try {
      const uploaded = await uploadImage(file, "requests");
      updateDraftItem(categoryId, { wasteImage: uploaded.url });
      toast.success("Waste photo uploaded");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to upload photo"
      );
    } finally {
      setUploadingCategoryId(null);
    }
  };

  const estimatedTotal = React.useMemo(() => {
    return selectedItems.reduce((sum, item) => {
      const weight = Number(item.estimatedWeight);
      if (!Number.isFinite(weight) || weight <= 0) return sum;
      return sum + weight * item.unitPrice;
    }, 0);
  }, [selectedItems]);

  const totalWeight = React.useMemo(() => {
    return selectedItems.reduce((sum, item) => {
      const weight = Number(item.estimatedWeight);
      return Number.isFinite(weight) && weight > 0 ? sum + weight : sum;
    }, 0);
  }, [selectedItems]);

  const selectedArea = areas.find((a) => a._id === areaId);

  const validateAndNext = () => {
    setStepErrors({});

    if (step === 1) {
      if (selectedItems.length === 0) {
        toast.error("Select at least one waste category to continue");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const errs: Record<string, string> = {};
      for (const item of selectedItems) {
        const w = Number(item.estimatedWeight);
        if (!Number.isFinite(w) || w <= 0) {
          errs[item.categoryId] = "Enter an estimated weight greater than 0 kg";
        } else if (w > 10000) {
          errs[item.categoryId] = "Weight must be 10,000 kg or less";
        }
      }
      if (Object.keys(errs).length > 0) {
        setStepErrors(errs);
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      const parsed = pickupInfoSchema.safeParse({
        areaId,
        pickupAddress,
        preferredDate,
        preferredTimeSlot,
        instructions,
      });
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "form");
          if (!errs[key]) errs[key] = issue.message;
        }
        setStepErrors(errs);
        return;
      }
      setStep(4);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await apiFetch<CollectionRequestRecord>("/requests", {
        method: "POST",
        body: JSON.stringify({
          areaId,
          pickupAddress: pickupAddress.trim(),
          preferredDate,
          preferredTimeSlot,
          instructions: instructions.trim() || undefined,
          items: selectedItems.map((item) => ({
            categoryId: item.categoryId,
            estimatedWeight: Number(item.estimatedWeight),
            description: item.description.trim() || undefined,
            wasteImage: item.wasteImage || undefined,
          })),
        }),
      });
      toast.success(res.message ?? "EcoCycle pickup request submitted!");
      router.push(`/dashboard/requests/${res.data._id}`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to submit request"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const minDate = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Request a Pickup
        </h1>
        <p className="text-sm text-muted-foreground">
          Submit your recyclable waste details for EcoCycle doorstep collection.
        </p>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {WIZARD_STEPS.map((wizardStep) => {
          const Icon = wizardStep.icon;
          const active = step === wizardStep.id;
          const done = step > wizardStep.id;
          return (
            <li
              key={wizardStep.id}
              className={cn(
                "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors",
                active
                  ? "border-primary bg-primary/5 font-medium text-foreground"
                  : done
                    ? "border-primary/40 bg-card text-foreground"
                    : "border-border bg-card/60 text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  done
                    ? "bg-primary text-primary-foreground"
                    : active
                      ? "bg-primary/15 text-primary"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {done ? <Check className="size-3.5" /> : wizardStep.id}
              </span>
              <Icon className="hidden size-4 shrink-0 sm:block" />
              <span className="truncate">{wizardStep.label}</span>
            </li>
          );
        })}
      </ol>

      {isLoadingOptions ? (
        <Card>
          <CardContent className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : loadError ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm font-medium text-destructive">{loadError}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={loadCatalog}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          {step === 1 && (
            <>
              <CardHeader>
                <CardTitle>Select waste categories</CardTitle>
                <CardDescription>
                  Choose one or more active categories for this pickup. Prices
                  are locked when your request is submitted.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {categories.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
                    No active waste categories are available yet. Please check
                    back soon.
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((category) => {
                      const isSelected = selectedItems.some(
                        (item) => item.categoryId === category._id
                      );
                      return (
                        <button
                          key={category._id}
                          type="button"
                          onClick={() => toggleCategory(category)}
                          className={cn(
                            "group relative flex flex-col overflow-hidden rounded-xl border text-left transition-all",
                            isSelected
                              ? "border-primary bg-primary/[0.03] ring-2 ring-primary/25"
                              : "border-border bg-card hover:border-primary/40"
                          )}
                        >
                          <div className="relative h-32 w-full overflow-hidden bg-muted">
                            <img
                              src={category.image}
                              alt={category.name}
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                            />
                            <div
                              className={cn(
                                "absolute top-2 right-2 flex size-6 items-center justify-center rounded-full border bg-background/90",
                                isSelected
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border"
                              )}
                            >
                              {isSelected && <Check className="size-3.5" />}
                            </div>
                          </div>
                          <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold text-foreground">
                                {category.name}
                              </span>
                              <Badge
                                variant="secondary"
                                className="shrink-0 font-mono text-xs tabular-nums"
                              >
                                ৳{category.pricePerKg.toFixed(2)}/kg
                              </Badge>
                            </div>
                            <p className="line-clamp-2 text-xs text-muted-foreground">
                              {category.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </>
          )}

          {step === 2 && (
            <>
              <CardHeader>
                <CardTitle>Estimated weights & optional photos</CardTitle>
                <CardDescription>
                  Provide an estimated weight in kilograms for each selected
                  category. Final fees are calculated after the operator weighs
                  your waste on pickup.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedItems.map((item) => {
                  const weightNum = Number(item.estimatedWeight);
                  const subtotal =
                    Number.isFinite(weightNum) && weightNum > 0
                      ? weightNum * item.unitPrice
                      : 0;
                  const isUploading = uploadingCategoryId === item.categoryId;

                  return (
                    <div
                      key={item.categoryId}
                      className="rounded-xl border bg-muted/15 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.image}
                            alt={item.categoryName}
                            className="size-11 rounded-lg border object-cover"
                          />
                          <div>
                            <p className="font-semibold">{item.categoryName}</p>
                            <p className="text-xs text-muted-foreground">
                              ৳{item.unitPrice.toFixed(2)} / kg
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">
                            Estimated subtotal
                          </p>
                          <p className="font-mono text-sm font-semibold tabular-nums">
                            ৳{subtotal.toFixed(2)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 md:grid-cols-3">
                        <div className="space-y-1.5">
                          <Label htmlFor={`weight-${item.categoryId}`}>
                            Estimated weight (kg) *
                          </Label>
                          <Input
                            id={`weight-${item.categoryId}`}
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={item.estimatedWeight}
                            onChange={(e) =>
                              updateDraftItem(item.categoryId, {
                                estimatedWeight: e.target.value,
                              })
                            }
                            aria-invalid={Boolean(stepErrors[item.categoryId])}
                          />
                          {stepErrors[item.categoryId] && (
                            <p className="text-xs text-destructive">
                              {stepErrors[item.categoryId]}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`desc-${item.categoryId}`}>
                            Notes (optional)
                          </Label>
                          <Input
                            id={`desc-${item.categoryId}`}
                            placeholder="e.g. 2 bags of rinsed PET bottles"
                            value={item.description}
                            onChange={(e) =>
                              updateDraftItem(item.categoryId, {
                                description: e.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label>Waste photo (optional)</Label>
                          {item.wasteImage ? (
                            <div className="flex items-center gap-2">
                              <img
                                src={item.wasteImage}
                                alt="Uploaded waste"
                                className="size-9 rounded-md border object-cover"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  updateDraftItem(item.categoryId, {
                                    wasteImage: "",
                                  })
                                }
                              >
                                <Trash2 className="size-3.5" />
                                Remove
                              </Button>
                            </div>
                          ) : (
                            <label className="flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-input bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
                              {isUploading ? (
                                <>
                                  <Loader2 className="size-3.5 animate-spin text-primary" />
                                  Uploading...
                                </>
                              ) : (
                                <>
                                  <ImagePlus className="size-3.5" />
                                  Upload photo (max 5MB)
                                </>
                              )}
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                disabled={isUploading}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (file) {
                                    handleUploadWasteImage(item.categoryId, file);
                                  }
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </>
          )}

          {step === 3 && (
            <>
              <CardHeader>
                <CardTitle>Pickup details</CardTitle>
                <CardDescription>
                  Select an active EcoCycle service area and your preferred
                  pickup window.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Service area *</Label>
                  {areas.length === 0 ? (
                    <p className="text-xs text-destructive">
                      No active service areas are currently available.
                    </p>
                  ) : (
                    <Select
                      value={areaId}
                      onValueChange={(value) => setAreaId(value ?? "")}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Choose a service area" />
                      </SelectTrigger>
                      <SelectContent>
                        {areas.map((area) => (
                          <SelectItem key={area._id} value={area._id}>
                            {area.name}, {area.city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {stepErrors.areaId && (
                    <p className="text-xs text-destructive">{stepErrors.areaId}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pickup-address">Full pickup address *</Label>
                  <Textarea
                    id="pickup-address"
                    rows={2}
                    placeholder="House / Apartment, Road, Block, Landmark"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    aria-invalid={Boolean(stepErrors.pickupAddress)}
                  />
                  {stepErrors.pickupAddress && (
                    <p className="text-xs text-destructive">
                      {stepErrors.pickupAddress}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="preferred-date">Preferred date *</Label>
                    <Input
                      id="preferred-date"
                      type="date"
                      min={minDate}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      aria-invalid={Boolean(stepErrors.preferredDate)}
                    />
                    {stepErrors.preferredDate && (
                      <p className="text-xs text-destructive">
                        {stepErrors.preferredDate}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Preferred time slot *</Label>
                    <Select
                      value={preferredTimeSlot}
                      onValueChange={(value) =>
                        setPreferredTimeSlot(value ?? TIME_SLOTS[0])
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select time slot" />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_SLOTS.map((slot) => (
                          <SelectItem key={slot} value={slot}>
                            {slot}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {stepErrors.preferredTimeSlot && (
                      <p className="text-xs text-destructive">
                        {stepErrors.preferredTimeSlot}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pickup-instructions">
                    Special instructions (optional)
                  </Label>
                  <Textarea
                    id="pickup-instructions"
                    rows={2}
                    placeholder="Gate code, call before arrival, floor number, etc."
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </div>
              </CardContent>
            </>
          )}

          {step === 4 && (
            <>
              <CardHeader>
                <CardTitle>Review & submit request</CardTitle>
                <CardDescription>
                  Confirm your items and pickup details. Your final EcoCycle fee
                  will be calculated from actual collected weight.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-lg border p-4">
                  <h3 className="mb-3 text-sm font-semibold">
                    Selected Waste Items ({selectedItems.length})
                  </h3>
                  <div className="space-y-2.5">
                    {selectedItems.map((item) => {
                      const weight = Number(item.estimatedWeight) || 0;
                      const subtotal = weight * item.unitPrice;
                      return (
                        <div
                          key={item.categoryId}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="flex items-center gap-2.5">
                            <img
                              src={item.image}
                              alt={item.categoryName}
                              className="size-8 rounded border object-cover"
                            />
                            <div>
                              <p className="font-medium">{item.categoryName}</p>
                              <p className="text-xs text-muted-foreground">
                                {weight.toFixed(1)} kg × ৳
                                {item.unitPrice.toFixed(2)}/kg
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-medium tabular-nums">
                            ৳{subtotal.toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <Separator className="my-3" />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      Total estimated weight
                    </span>
                    <span className="font-mono tabular-nums">
                      {totalWeight.toFixed(2)} kg
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="font-semibold">Estimated fee</span>
                    <span className="font-mono text-lg font-semibold text-primary tabular-nums">
                      ৳{estimatedTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Service area</p>
                    <p className="font-medium">
                      {selectedArea
                        ? `${selectedArea.name}, ${selectedArea.city}`
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Preferred schedule
                    </p>
                    <p className="font-medium">
                      {preferredDate} · {preferredTimeSlot}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground">Address</p>
                    <p className="font-medium">{pickupAddress}</p>
                  </div>
                  {instructions.trim() && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-muted-foreground">
                        Instructions
                      </p>
                      <p className="font-medium">{instructions}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </>
          )}

          <CardFooter className="flex items-center justify-between border-t bg-muted/30 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep((prev) => Math.max(1, prev - 1))}
              disabled={step === 1 || isSubmitting}
            >
              <ChevronLeft className="size-4" />
              Back
            </Button>

            <div className="flex items-center gap-3">
              {selectedItems.length > 0 && step < 4 && (
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  Est.{" "}
                  <strong className="font-mono text-foreground">
                    ৳{estimatedTotal.toFixed(2)}
                  </strong>
                </span>
              )}
              {step < 4 ? (
                <Button type="button" onClick={validateAndNext}>
                  Continue
                  <ChevronRight className="size-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                  Submit Request
                </Button>
              )}
            </div>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
