"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Tags,
  CheckCircle2,
  Ban,
  Banknote,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { WasteCategory } from "@/types/admin";
import { CategoryFormDialog } from "@/components/admin/category-form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = React.useState<WasteCategory[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] =
    React.useState<WasteCategory | null>(null);
  const [deletingCategory, setDeletingCategory] =
    React.useState<WasteCategory | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  const fetchCategories = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch<WasteCategory[]>("/admin/categories");
      setCategories(res.data ?? []);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load categories";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return categories.filter((category) => {
      if (statusFilter === "active" && !category.isActive) return false;
      if (statusFilter === "inactive" && category.isActive) return false;
      if (!query) return true;
      return (
        category.name.toLowerCase().includes(query) ||
        category.description.toLowerCase().includes(query) ||
        category.acceptedExamples.some((ex) => ex.toLowerCase().includes(query))
      );
    });
  }, [categories, search, statusFilter]);

  const stats = React.useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => c.isActive).length;
    const inactive = total - active;
    const avgPrice =
      total > 0
        ? categories.reduce((sum, c) => sum + c.pricePerKg, 0) / total
        : 0;
    return { total, active, inactive, avgPrice };
  }, [categories]);

  const handleToggleActive = async (category: WasteCategory) => {
    setTogglingId(category._id);
    try {
      const nextState = !category.isActive;
      await apiFetch(`/admin/categories/${category._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextState }),
      });
      setCategories((prev) =>
        prev.map((item) =>
          item._id === category._id ? { ...item, isActive: nextState } : item
        )
      );
      toast.success(
        `${category.name} ${nextState ? "activated" : "deactivated"}`
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not update status"
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    try {
      const res = await apiFetch(`/admin/categories/${deletingCategory._id}`, {
        method: "DELETE",
      });
      toast.success(
        res.message ??
          (res.deactivated ? "Category deactivated" : "Category deleted")
      );
      setDeletingCategory(null);
      await fetchCategories();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to remove category"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const openCreate = () => {
    setEditingCategory(null);
    setDialogOpen(true);
  };

  const openEdit = (category: WasteCategory) => {
    setEditingCategory(category);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Waste Categories
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage collectible materials, per-kilogram pricing, and preparation
            guidelines.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchCategories}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            Add Category
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Categories
            </CardTitle>
            <Tags className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {stats.total}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active
            </CardTitle>
            <CheckCircle2 className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {stats.active}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Inactive
            </CardTitle>
            <Ban className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {stats.inactive}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg. Price / kg
            </CardTitle>
            <Banknote className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              ৳{stats.avgPrice.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Category Catalog</CardTitle>
            <CardDescription>
              Categories linked to past requests are deactivated instead of
              deleted.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories..."
                className="w-full pl-8 sm:w-56"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value ?? "all")}
            >
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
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
                onClick={fetchCategories}
              >
                Try again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed py-12 text-center">
              <Tags className="mx-auto mb-2 size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">No categories found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {categories.length === 0
                  ? "Create your first waste category to get started."
                  : "Adjust your search or status filter."}
              </p>
              {categories.length === 0 && (
                <Button size="sm" className="mt-4" onClick={openCreate}>
                  <Plus className="size-4" />
                  Add Category
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Category</TableHead>
                    <TableHead>Accepted examples</TableHead>
                    <TableHead className="text-right">Price / kg</TableHead>
                    <TableHead className="text-center">Requests</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((category) => (
                    <TableRow key={category._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <img
                            src={category.image}
                            alt={category.name}
                            className="size-11 shrink-0 rounded-lg border object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {category.name}
                            </p>
                            <p className="max-w-[260px] truncate text-xs text-muted-foreground">
                              {category.description}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex max-w-[240px] flex-wrap gap-1">
                          {category.acceptedExamples.length > 0 ? (
                            <>
                              {category.acceptedExamples
                                .slice(0, 3)
                                .map((example) => (
                                  <Badge
                                    key={example}
                                    variant="secondary"
                                    className="font-normal"
                                  >
                                    {example}
                                  </Badge>
                                ))}
                              {category.acceptedExamples.length > 3 && (
                                <Badge variant="outline" className="font-normal">
                                  +{category.acceptedExamples.length - 3}
                                </Badge>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              None listed
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm font-medium tabular-nums">
                        ৳{category.pricePerKg.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        <Badge variant="outline">{category.requestCount}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="inline-flex items-center gap-2">
                          <Switch
                            checked={category.isActive}
                            disabled={togglingId === category._id}
                            onCheckedChange={() => handleToggleActive(category)}
                            aria-label={`Toggle ${category.name} status`}
                          />
                          <Badge
                            variant={category.isActive ? "default" : "secondary"}
                            className="min-w-[62px] justify-center"
                          >
                            {category.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEdit(category)}
                            aria-label={`Edit ${category.name}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeletingCategory(category)}
                            aria-label={`Delete ${category.name}`}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <CategoryFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editingCategory}
        onSaved={fetchCategories}
      />

      <AlertDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deletingCategory && deletingCategory.requestCount > 0
                ? "Deactivate waste category?"
                : "Delete waste category?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deletingCategory && deletingCategory.requestCount > 0 ? (
                <>
                  <strong>{deletingCategory.name}</strong> is referenced by{" "}
                  {deletingCategory.requestCount} collection{" "}
                  {deletingCategory.requestCount === 1 ? "request" : "requests"}
                  . Confirming will mark it as <strong>Inactive</strong> so
                  historical records remain intact.
                </>
              ) : (
                <>
                  This will permanently remove{" "}
                  <strong>{deletingCategory?.name}</strong> from the catalog.
                  This action cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              {deletingCategory && deletingCategory.requestCount > 0
                ? "Deactivate"
                : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
