"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { Operator } from "@/types/admin";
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
import { Switch } from "@/components/ui/switch";

const createOperatorSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(6, "Phone number is required").max(30),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  isActive: z.boolean(),
});

const editOperatorSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(6, "Phone number is required").max(30),
  password: z
    .string()
    .refine((value) => value.length === 0 || value.length >= 8, {
      message: "New password must be at least 8 characters",
    }),
  isActive: z.boolean(),
});

type OperatorFormValues = z.infer<typeof createOperatorSchema>;

interface OperatorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  operator: Operator | null;
  onSaved: () => void;
}

export function OperatorFormDialog({
  open,
  onOpenChange,
  operator,
  onSaved,
}: OperatorFormDialogProps) {
  const isEditing = Boolean(operator);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OperatorFormValues>({
    resolver: zodResolver(isEditing ? editOperatorSchema : createOperatorSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      isActive: true,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    if (operator) {
      reset({
        name: operator.name,
        email: operator.email,
        phone: operator.phone,
        password: "",
        isActive: operator.isActive,
      });
    } else {
      reset({
        name: "",
        email: "",
        phone: "",
        password: "",
        isActive: true,
      });
    }
  }, [open, operator, reset]);

  const onSubmit = async (values: OperatorFormValues) => {
    try {
      if (isEditing && operator) {
        const payload: {
          name: string;
          phone: string;
          isActive: boolean;
          password?: string;
        } = {
          name: values.name,
          phone: values.phone,
          isActive: values.isActive,
        };
        if (values.password.trim()) {
          payload.password = values.password;
        }
        await apiFetch(`/admin/operators/${operator.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("Operator updated");
      } else {
        await apiFetch("/admin/operators", {
          method: "POST",
          body: JSON.stringify({
            name: values.name,
            email: values.email,
            phone: values.phone,
            password: values.password,
          }),
        });
        toast.success("Operator account created");
      }
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Could not save operator"
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit operator" : "Create operator account"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update contact info, account status, or reset password."
              : "Operators can sign in immediately with email and password."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="op-name">Full name</Label>
            <Input
              id="op-name"
              placeholder="e.g. Rahim Uddin"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-email">Email</Label>
            <Input
              id="op-email"
              type="email"
              placeholder="operator@ecocycle.com"
              disabled={isEditing}
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-phone">Phone number</Label>
            <Input
              id="op-phone"
              placeholder="+880 1XXX-XXXXXX"
              aria-invalid={Boolean(errors.phone)}
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-xs text-destructive">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-password">
              {isEditing ? "Reset password (optional)" : "Initial password"}
            </Label>
            <Input
              id="op-password"
              type="password"
              placeholder={
                isEditing ? "Leave blank to keep current" : "Minimum 8 characters"
              }
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          {isEditing && (
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Account active</p>
                <p className="text-xs text-muted-foreground">
                  Deactivating signs the operator out and blocks new assignments.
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
          )}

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
              {isEditing ? "Save changes" : "Create operator"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
