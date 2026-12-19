"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { RecyclingCenter } from "@/types/admin";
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

const centerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Center name must be at least 2 characters")
    .max(120),
  address: z.string().trim().max(300),
  isActive: z.boolean(),
});

type CenterFormValues = z.infer<typeof centerFormSchema>;

interface CenterFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  center: RecyclingCenter | null;
  onSaved: () => void;
}

export function CenterFormDialog({
  open,
  onOpenChange,
  center,
  onSaved,
}: CenterFormDialogProps) {
  const isEditing = Boolean(center);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CenterFormValues>({
    resolver: zodResolver(centerFormSchema),
    defaultValues: {
      name: "",
      address: "",
      isActive: true,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    if (center) {
      reset({
        name: center.name,
        address: center.address ?? "",
        isActive: center.isActive,
      });
    } else {
      reset({
        name: "",
        address: "",
        isActive: true,
      });
    }
  }, [open, center, reset]);

  const onSubmit = async (values: CenterFormValues) => {
    try {
      if (isEditing && center) {
        await apiFetch(`/admin/recycling-centers/${center._id}`, {
          method: "PATCH",
          body: JSON.stringify(values),
        });
        toast.success("Recycling center updated");
      } else {
        await apiFetch("/admin/recycling-centers", {
          method: "POST",
          body: JSON.stringify(values),
        });
        toast.success("Recycling center created");
      }
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Could not save recycling center"
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit recycling center" : "Add recycling center"}
          </DialogTitle>
          <DialogDescription>
            Operators assign collected recyclable items to active centers.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="center-name">Center name</Label>
            <Input
              id="center-name"
              placeholder="e.g. GreenLoop Material Recovery"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="center-address">Address (optional)</Label>
            <Textarea
              id="center-address"
              rows={3}
              placeholder="Full facility address."
              aria-invalid={Boolean(errors.address)}
              {...register("address")}
            />
            {errors.address && (
              <p className="text-xs text-destructive">
                {errors.address.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Active center</p>
              <p className="text-xs text-muted-foreground">
                Make this facility selectable during recycling processing.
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
              {isEditing ? "Save changes" : "Create center"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
