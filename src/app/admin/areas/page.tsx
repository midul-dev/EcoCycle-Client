"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  MapPin,
  Building2,
  RefreshCw,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { cn } from "cn";
import { apiFetch, ApiError } from "@/lib/api";
import type { RecyclingCenter, ServiceArea } from "@/types/admin";
import { AreaFormDialog } from "@/components/admin/area-form-dialog";
import { CenterFormDialog } from "@/components/admin/center-form-dialog";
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

type ActiveTab = "areas" | "centers";

export default function AdminAreasPage() {
  const [activeTab, setActiveTab] = React.useState<ActiveTab>("areas");

  const [areas, setAreas] = React.useState<ServiceArea[]>([]);
  const [centers, setCenters] = React.useState<RecyclingCenter[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [cityFilter, setCityFilter] = React.useState<string>("all");

  const [areaDialogOpen, setAreaDialogOpen] = React.useState(false);
  const [editingArea, setEditingArea] = React.useState<ServiceArea | null>(null);
  const [deletingArea, setDeletingArea] = React.useState<ServiceArea | null>(null);

  const [centerDialogOpen, setCenterDialogOpen] = React.useState(false);
  const [editingCenter, setEditingCenter] =
    React.useState<RecyclingCenter | null>(null);
  const [deletingCenter, setDeletingCenter] =
    React.useState<RecyclingCenter | null>(null);

  const [isDeleting, setIsDeleting] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  const fetchAll = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [areasRes, centersRes] = await Promise.all([
        apiFetch<ServiceArea[]>("/admin/areas"),
        apiFetch<RecyclingCenter[]>("/admin/recycling-centers"),
      ]);
      setAreas(areasRes.data ?? []);
      setCenters(centersRes.data ?? []);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load location data"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const cities = React.useMemo(() => {
    const unique = new Set(areas.map((area) => area.city).filter(Boolean));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [areas]);

  const filteredAreas = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return areas.filter((area) => {
      if (statusFilter === "active" && !area.isActive) return false;
      if (statusFilter === "inactive" && area.isActive) return false;
      if (cityFilter !== "all" && area.city !== cityFilter) return false;
      if (!query) return true;
      return (
        area.name.toLowerCase().includes(query) ||
        area.city.toLowerCase().includes(query) ||
        (area.description ?? "").toLowerCase().includes(query)
      );
    });
  }, [areas, search, statusFilter, cityFilter]);

  const filteredCenters = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return centers.filter((center) => {
      if (statusFilter === "active" && !center.isActive) return false;
      if (statusFilter === "inactive" && center.isActive) return false;
      if (!query) return true;
      return (
        center.name.toLowerCase().includes(query) ||
        (center.address ?? "").toLowerCase().includes(query)
      );
    });
  }, [centers, search, statusFilter]);

  const handleToggleArea = async (area: ServiceArea) => {
    setTogglingId(area._id);
    try {
      const nextState = !area.isActive;
      await apiFetch(`/admin/areas/${area._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextState }),
      });
      setAreas((prev) =>
        prev.map((item) =>
          item._id === area._id ? { ...item, isActive: nextState } : item
        )
      );
      toast.success(`${area.name} ${nextState ? "activated" : "deactivated"}`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not update area status"
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleToggleCenter = async (center: RecyclingCenter) => {
    setTogglingId(center._id);
    try {
      const nextState = !center.isActive;
      await apiFetch(`/admin/recycling-centers/${center._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextState }),
      });
      setCenters((prev) =>
        prev.map((item) =>
          item._id === center._id ? { ...item, isActive: nextState } : item
        )
      );
      toast.success(`${center.name} ${nextState ? "activated" : "deactivated"}`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not update center status"
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDeleteArea = async () => {
    if (!deletingArea) return;
    setIsDeleting(true);
    try {
      const res = await apiFetch(`/admin/areas/${deletingArea._id}`, {
        method: "DELETE",
      });
      toast.success(
        res.message ??
          (res.deactivated ? "Service area deactivated" : "Service area deleted")
      );
      setDeletingArea(null);
      await fetchAll();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to remove service area"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteCenter = async () => {
    if (!deletingCenter) return;
    setIsDeleting(true);
    try {
      const res = await apiFetch(
        `/admin/recycling-centers/${deletingCenter._id}`,
        { method: "DELETE" }
      );
      toast.success(
        res.message ??
          (res.deactivated
            ? "Recycling center deactivated"
            : "Recycling center deleted")
      );
      setDeletingCenter(null);
      await fetchAll();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to remove recycling center"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const activeAreasCount = areas.filter((a) => a.isActive).length;
  const activeCentersCount = centers.filter((c) => c.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Service Areas & Recycling Centers
          </h1>
          <p className="text-sm text-muted-foreground">
            Control supported pickup zones and partner material recovery
            facilities.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchAll}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          {activeTab === "areas" ? (
            <Button
              onClick={() => {
                setEditingArea(null);
                setAreaDialogOpen(true);
              }}
            >
              <Plus className="size-4" />
              Add Service Area
            </Button>
          ) : (
            <Button
              onClick={() => {
                setEditingCenter(null);
                setCenterDialogOpen(true);
              }}
            >
              <Plus className="size-4" />
              Add Recycling Center
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Service Areas
            </CardTitle>
            <MapPin className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {areas.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Zones
            </CardTitle>
            <CheckCircle2 className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {activeAreasCount}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Recycling Centers
            </CardTitle>
            <Building2 className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {centers.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Centers
            </CardTitle>
            <CheckCircle2 className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {activeCentersCount}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="inline-flex rounded-lg border bg-background p-1">
        <button
          type="button"
          onClick={() => {
            setActiveTab("areas");
            setSearch("");
            setStatusFilter("all");
          }}
          className={cn(
            "inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
            activeTab === "areas"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <MapPin className="size-4" />
          Service Areas ({areas.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("centers");
            setSearch("");
            setStatusFilter("all");
            setCityFilter("all");
          }}
          className={cn(
            "inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
            activeTab === "centers"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Building2 className="size-4" />
          Recycling Centers ({centers.length})
        </button>
      </div>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              {activeTab === "areas"
                ? "Pickup Coverage Zones"
                : "Partner Recycling Facilities"}
            </CardTitle>
            <CardDescription>
              {activeTab === "areas"
                ? "Only active service areas appear in the customer pickup form."
                : "Active centers can be selected by operators when processing recycling."}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === "areas"
                    ? "Search areas..."
                    : "Search centers..."
                }
                className="w-full pl-8 sm:w-52"
              />
            </div>

            {activeTab === "areas" && cities.length > 0 && (
              <Select
                value={cityFilter}
                onValueChange={(value) => setCityFilter(value ?? "all")}
              >
                <SelectTrigger className="w-full sm:w-36">
                  <SelectValue placeholder="City" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All cities</SelectItem>
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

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
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center">
              <p className="text-sm font-medium text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={fetchAll}
              >
                Try again
              </Button>
            </div>
          ) : activeTab === "areas" ? (
            filteredAreas.length === 0 ? (
              <div className="rounded-lg border border-dashed py-12 text-center">
                <MapPin className="mx-auto mb-2 size-8 text-muted-foreground/60" />
                <p className="text-sm font-medium">No service areas found</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {areas.length === 0
                    ? "Add your first zone so customers can request pickups."
                    : "Try adjusting your search or filters."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Area</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-center">Requests</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAreas.map((area) => (
                      <TableRow key={area._id}>
                        <TableCell className="font-medium">{area.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{area.city}</Badge>
                        </TableCell>
                        <TableCell className="max-w-[260px] truncate text-sm text-muted-foreground">
                          {area.description || "—"}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                          <Badge variant="secondary">{area.requestCount}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="inline-flex items-center gap-2">
                            <Switch
                              checked={area.isActive}
                              disabled={togglingId === area._id}
                              onCheckedChange={() => handleToggleArea(area)}
                              aria-label={`Toggle ${area.name} status`}
                            />
                            <Badge
                              variant={area.isActive ? "default" : "secondary"}
                              className="min-w-[62px] justify-center"
                            >
                              {area.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => {
                                setEditingArea(area);
                                setAreaDialogOpen(true);
                              }}
                              aria-label={`Edit ${area.name}`}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => setDeletingArea(area)}
                              aria-label={`Delete ${area.name}`}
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
            )
          ) : filteredCenters.length === 0 ? (
            <div className="rounded-lg border border-dashed py-12 text-center">
              <Building2 className="mx-auto mb-2 size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">No recycling centers found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {centers.length === 0
                  ? "Add your first partner recycling center."
                  : "Try adjusting your search or filter."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Center name</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead className="text-center">Requests</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCenters.map((center) => (
                    <TableRow key={center._id}>
                      <TableCell className="font-medium">
                        {center.name}
                      </TableCell>
                      <TableCell className="max-w-[300px] truncate text-sm text-muted-foreground">
                        {center.address || "—"}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        <Badge variant="secondary">{center.requestCount}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="inline-flex items-center gap-2">
                          <Switch
                            checked={center.isActive}
                            disabled={togglingId === center._id}
                            onCheckedChange={() => handleToggleCenter(center)}
                            aria-label={`Toggle ${center.name} status`}
                          />
                          <Badge
                            variant={center.isActive ? "default" : "secondary"}
                            className="min-w-[62px] justify-center"
                          >
                            {center.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => {
                              setEditingCenter(center);
                              setCenterDialogOpen(true);
                            }}
                            aria-label={`Edit ${center.name}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeletingCenter(center)}
                            aria-label={`Delete ${center.name}`}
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

      <AreaFormDialog
        open={areaDialogOpen}
        onOpenChange={setAreaDialogOpen}
        area={editingArea}
        onSaved={fetchAll}
      />

      <CenterFormDialog
        open={centerDialogOpen}
        onOpenChange={setCenterDialogOpen}
        center={editingCenter}
        onSaved={fetchAll}
      />

      <AlertDialog
        open={Boolean(deletingArea)}
        onOpenChange={(open) => {
          if (!open) setDeletingArea(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deletingArea && deletingArea.requestCount > 0
                ? "Deactivate service area?"
                : "Delete service area?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deletingArea && deletingArea.requestCount > 0 ? (
                <>
                  <strong>{deletingArea.name}</strong> has{" "}
                  {deletingArea.requestCount} associated collection{" "}
                  {deletingArea.requestCount === 1 ? "request" : "requests"}. It
                  will be marked <strong>Inactive</strong> instead of deleted.
                </>
              ) : (
                <>
                  This will permanently delete{" "}
                  <strong>{deletingArea?.name}</strong> ({deletingArea?.city}).
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDeleteArea}
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              {deletingArea && deletingArea.requestCount > 0
                ? "Deactivate"
                : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deletingCenter)}
        onOpenChange={(open) => {
          if (!open) setDeletingCenter(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deletingCenter && deletingCenter.requestCount > 0
                ? "Deactivate recycling center?"
                : "Delete recycling center?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deletingCenter && deletingCenter.requestCount > 0 ? (
                <>
                  <strong>{deletingCenter.name}</strong> is referenced by{" "}
                  {deletingCenter.requestCount} collection{" "}
                  {deletingCenter.requestCount === 1 ? "request" : "requests"}.
                  It will be marked <strong>Inactive</strong> instead of deleted.
                </>
              ) : (
                <>
                  This will permanently delete{" "}
                  <strong>{deletingCenter?.name}</strong>.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDeleteCenter}
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              {deletingCenter && deletingCenter.requestCount > 0
                ? "Deactivate"
                : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
