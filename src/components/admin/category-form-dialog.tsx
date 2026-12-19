"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2, X, Plus } from "lucide-react";
import { apiFetch, ApiError, uploadImage } from "@/lib/api";
import type { WasteCategory } from "@/types/admin";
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
import { Badge } from "@/components/ui/badge";

const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(80, "Category name must be 80 characters or fewer"),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(500, "Description must be 500 characters or fewer"),
  image: z.string().trim().url("Upload a category image or provide a valid URL"),
  pricePerKg: z
    .number({ message: "Enter a valid number" })
    .min(0, "Price per kg cannot be negative")
    .max(100000, "Price per kg is too high"),
  isActive: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: WasteCategory | null;
  onSaved: () => void;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  onSaved,
}: CategoryFormDialogProps) {
  const isEditing = Boolean(category);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [acceptedExamples, setAcceptedExamples] = React.useState<string[]>([]);
  const [exampleInput, setExampleInput] = React.useState("");
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      description: "",
      image: "",
      pricePerKg: 0,
      isActive: true,
    },
  });

  const imageUrl = watch("image");

  React.useEffect(() => {
    if (!open) return;
    setUploadError(null);
    setExampleInput("");
    setShowUrlInput(false);

    if (category) {
      reset({
        name: category.name,
        description: category.description,
        image: category.image,
        pricePerKg: category.pricePerKg,
        isActive: category.isActive,
      });
      setAcceptedExamples(category.acceptedExamples ?? []);
    } else {
      reset({
        name: "",
        description: "",
        image: "",
        pricePerKg: 0,
        isActive: true,
      });
      setAcceptedExamples([]);
    }
  }, [open, category, reset]);

  const handleAddExample = () => {
    const trimmed = exampleInput.trim();
    if (!trimmed) return;
    if (
      acceptedExamples.some((item) => item.toLowerCase() === trimmed.toLowerCase())
    ) {
      setExampleInput("");
      return;
    }
    setAcceptedExamples((prev) => [...prev, trimmed]);
    setExampleInput("");
  };

  const handleRemoveExample = (target: string) => {
    setAcceptedExamples((prev) => prev.filter((item) => item !== target));
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const uploaded = await uploadImage(file, "categories");
      setValue("image", uploaded.url, { shouldValidate: true });
      toast.success("Image uploaded to Cloudinary");
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Image upload failed";
      setUploadError(message);
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit = async (values: CategoryFormValues) => {
    try {
      const payload = {
        ...values,
        acceptedExamples,
      };

      if (isEditing && category) {
        await apiFetch(`/admin/categories/${category._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("Waste category updated");
      } else {
        await apiFetch("/admin/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("Waste category created");
      }

      onOpenChange(false);
      onSaved();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not save category";
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit waste category" : "Add waste category"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update pricing, image, or accepted item guidelines."
              : "Create a new recyclable or collectible waste category."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="cat-image-upload">Category image</Label>
              <button
                type="button"
                className="text-xs font-medium text-primary hover:underline"
                onClick={() => setShowUrlInput((prev) => !prev)}
              >
                {showUrlInput ? "Hide URL input" : "Paste image URL"}
              </button>
            </div>

            <input
              ref={fileInputRef}
              id="cat-image-upload"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleFileChange}
            />

            {imageUrl ? (
              <div className="relative overflow-hidden rounded-lg border bg-muted/30">
                <img
                  src={imageUrl}
                  alt="Category preview"
                  className="h-40 w-full object-cover"
                />
                <div className="absolute right-2 bottom-2 flex gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {isUploading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3.5" />
                    )}
                    Replace
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="destructive"
                    onClick={() => setValue("image", "", { shouldValidate: true })}
                    aria-label="Remove image"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-input bg-muted/20 px-4 text-center transition-colors hover:border-primary/50 hover:bg-muted/40 disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="size-6 animate-spin text-primary" />
                    <span className="text-xs font-medium text-muted-foreground">
                      Uploading image...
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <ImagePlus className="size-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Click to upload an image
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PNG, JPG, WebP up to 5MB
                      </p>
                    </div>
                  </>
                )}
              </button>
            )}

            {showUrlInput && (
              <Input
                placeholder="https://res.cloudinary.com/..."
                {...register("image")}
              />
            )}

            {uploadError && (
              <p className="text-xs text-destructive">{uploadError}</p>
            )}
            {errors.image && (
              <p className="text-xs text-destructive">{errors.image.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Name</Label>
              <Input
                id="cat-name"
                placeholder="e.g. Plastic Bottles"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-price">Price per kg (BDT)</Label>
              <Input
                id="cat-price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                aria-invalid={Boolean(errors.pricePerKg)}
                {...register("pricePerKg", { valueAsNumber: true })}
              />
              {errors.pricePerKg && (
                <p className="text-xs text-destructive">
                  {errors.pricePerKg.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-description">Description</Label>
            <Textarea
              id="cat-description"
              rows={3}
              placeholder="Explain what belongs in this category and how customers should prepare it."
              aria-invalid={Boolean(errors.description)}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-examples">Accepted examples</Label>
            <div className="flex gap-2">
              <Input
                id="cat-examples"
                placeholder="e.g. PET bottles, Milk jugs"
                value={exampleInput}
                onChange={(e) => setExampleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddExample();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddExample}
              >
                <Plus className="size-4" />
                Add
              </Button>
            </div>
            {acceptedExamples.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {acceptedExamples.map((example) => (
                  <Badge
                    key={example}
                    variant="secondary"
                    className="gap-1 pr-1"
                  >
                    {example}
                    <button
                      type="button"
                      onClick={() => handleRemoveExample(example)}
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                      aria-label={`Remove ${example}`}
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Active category</p>
              <p className="text-xs text-muted-foreground">
                Inactive categories are hidden from customer pickup requests.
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
              disabled={isSubmitting || isUploading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || isUploading}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isEditing ? "Save changes" : "Create category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
