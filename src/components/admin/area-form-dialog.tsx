"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { ServiceArea } from "@/types/admin";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

const areaFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Area name must be at least 2 characters")
    .max(100),
  city: z.string().trim().min(2, "City must be at least 2 characters").max(100),
  description: z.string().trim().max(400),
  isActive: z.boolean(),
});

type AreaFormValues = z.infer<typeof areaFormSchema>;

interface AreaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  area: ServiceArea | null;
  onSaved: () => void;
}

export function AreaFormDialog({
  open,
  onOpenChange,
  area,
  onSaved,
}: AreaFormDialogProps) {
  const isEditing = Boolean(area);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AreaFormValues>({
    resolver: zodResolver(areaFormSchema),
    defaultValues: {
      name: "",
      city: "",
      description: "",
      isActive: true,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    if (area) {
      reset({
        name: area.name,
        city: area.city,
        description: area.description ?? "",
        isActive: area.isActive,
      });
    } else {
      reset({
        name: "",
        city: "",
        description: "",
        isActive: true,
      });
    }
  }, [open, area, reset]);

  const onSubmit = async (values: AreaFormValues) => {
    try {
      if (isEditing && area) {
        await apiFetch(`/admin/areas/${area._id}`, {
          method: "PATCH",
          body: JSON.stringify(values),
        });
        toast.success("Service area updated");
      } else {
        await apiFetch("/admin/areas", {
          method: "POST",
          body: JSON.stringify(values),
        });
        toast.success("Service area created");
      }
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Could not save service area"
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit service area" : "Add service area"}
          </DialogTitle>
          <DialogDescription>
            Customers can only schedule pickups in active service areas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="area-name">Area / Zone name</Label>
            <Input
              id="area-name"
              placeholder="e.g. Dhanmondi"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="area-city">City</Label>
            <Input
              id="area-city"
              placeholder="e.g. Dhaka"
              aria-invalid={Boolean(errors.city)}
              {...register("city")}
            />
            {errors.city && (
              <p className="text-xs text-destructive">{errors.city.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="area-description">Description (optional)</Label>
            <Textarea
              id="area-description"
              rows={3}
              placeholder="Coverage boundaries, landmarks, or pickup notes."
              aria-invalid={Boolean(errors.description)}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Active area</p>
              <p className="text-xs text-muted-foreground">
                Allow customers to select this zone for pickup.
              </p>
            </div>
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isEditing ? "Save changes" : "Create area"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
