"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  UserCheck,
  ClipboardList,
  Scale,
  RefreshCw,
  Loader2,
  Power,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { Operator } from "@/types/admin";
import { OperatorFormDialog } from "@/components/admin/operator-form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "OP";
}

export default function AdminOperatorsPage() {
  const [operators, setOperators] = React.useState<Operator[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingOperator, setEditingOperator] =
    React.useState<Operator | null>(null);
  const [statusTarget, setStatusTarget] = React.useState<Operator | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Operator | null>(null);
  const [isMutating, setIsMutating] = React.useState(false);

  const fetchOperators = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch<Operator[]>("/admin/operators");
      setOperators(res.data ?? []);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load operators"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchOperators();
  }, [fetchOperators]);

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return operators.filter((operator) => {
      if (statusFilter === "active" && !operator.isActive) return false;
      if (statusFilter === "inactive" && operator.isActive) return false;
      if (!query) return true;
      return (
        operator.name.toLowerCase().includes(query) ||
        operator.email.toLowerCase().includes(query) ||
        operator.phone.toLowerCase().includes(query)
      );
    });
  }, [operators, search, statusFilter]);

  const summary = React.useMemo(() => {
    return operators.reduce(
      (acc, op) => ({
        total: acc.total + 1,
        active: acc.active + (op.isActive ? 1 : 0),
        assigned: acc.assigned + op.stats.totalAssigned,
        weight: acc.weight + op.stats.totalCollectedWeight,
      }),
      { total: 0, active: 0, assigned: 0, weight: 0 }
    );
  }, [operators]);

  const handleConfirmStatusToggle = async () => {
    if (!statusTarget) return;
    setIsMutating(true);
    try {
      const nextActive = !statusTarget.isActive;
      await apiFetch(`/admin/operators/${statusTarget.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextActive }),
      });
      toast.success(
        `${statusTarget.name} ${nextActive ? "activated" : "deactivated"}`
      );
      setStatusTarget(null);
      await fetchOperators();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update operator status"
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsMutating(true);
    try {
      await apiFetch(`/admin/operators/${deleteTarget.id}`, {
        method: "DELETE",
      });
      toast.success("Operator deleted");
      setDeleteTarget(null);
      await fetchOperators();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete operator"
      );
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Operators</h1>
          <p className="text-sm text-muted-foreground">
            Create field operator accounts, monitor pickup workloads, and manage
            access.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchOperators}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button
            onClick={() => {
              setEditingOperator(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="size-4" />
            Add Operator
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Operators
            </CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {summary.total}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Operators
            </CardTitle>
            <UserCheck className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {summary.active}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Assigned Pickups
            </CardTitle>
            <ClipboardList className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {summary.assigned}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Collected
            </CardTitle>
            <Scale className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {summary.weight.toFixed(1)} kg
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Operator Roster</CardTitle>
            <CardDescription>
              Operators with assigned requests cannot be deleted; deactivate
              them to revoke access.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone..."
                className="w-full pl-8 sm:w-60"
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
                onClick={fetchOperators}
              >
                Try again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed py-12 text-center">
              <Users className="mx-auto mb-2 size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">No operators found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {operators.length === 0
                  ? "Create your first operator account to handle pickups."
                  : "Adjust your search or status filter."}
              </p>
              {operators.length === 0 && (
                <Button
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setEditingOperator(null);
                    setDialogOpen(true);
                  }}
                >
                  <Plus className="size-4" />
                  Add Operator
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Operator</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead className="text-center">Assigned</TableHead>
                    <TableHead className="text-center">Active</TableHead>
                    <TableHead className="text-center">Completed</TableHead>
                    <TableHead className="text-right">Collected</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((operator) => (
                    <TableRow key={operator.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="size-9">
                            <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">
                              {getInitials(operator.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {operator.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {operator.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {operator.phone || "—"}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        {operator.stats.totalAssigned}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        <Badge variant="outline">
                          {operator.stats.activeAssigned}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        {operator.stats.completedCount}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {operator.stats.totalCollectedWeight.toFixed(1)} kg
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={operator.isActive ? "default" : "secondary"}
                        >
                          {operator.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => {
                              setEditingOperator(operator);
                              setDialogOpen(true);
                            }}
                            aria-label={`Edit ${operator.name}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setStatusTarget(operator)}
                            aria-label={
                              operator.isActive
                                ? `Deactivate ${operator.name}`
                                : `Activate ${operator.name}`
                            }
                            title={
                              operator.isActive ? "Deactivate" : "Activate"
                            }
                          >
                            <Power className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleteTarget(operator)}
                            aria-label={`Delete ${operator.name}`}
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

      <OperatorFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        operator={editingOperator}
        onSaved={fetchOperators}
      />

      <AlertDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.isActive
                ? "Deactivate operator?"
                : "Activate operator?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.isActive ? (
                <>
                  <strong>{statusTarget.name}</strong> will be signed out of all
                  active sessions and cannot be assigned new pickup requests
                  until reactivated.
                </>
              ) : (
                <>
                  <strong>{statusTarget?.name}</strong> will regain access to
                  the Operator portal and can receive new assignments.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={statusTarget?.isActive ? "destructive" : "default"}
              disabled={isMutating}
              onClick={handleConfirmStatusToggle}
            >
              {isMutating && <Loader2 className="size-4 animate-spin" />}
              {statusTarget?.isActive ? "Deactivate" : "Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteTarget && deleteTarget.stats.totalAssigned > 0
                ? "Operator cannot be deleted"
                : "Delete operator account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && deleteTarget.stats.totalAssigned > 0 ? (
                <>
                  <strong>{deleteTarget.name}</strong> has{" "}
                  {deleteTarget.stats.totalAssigned} assigned collection{" "}
                  {deleteTarget.stats.totalAssigned === 1
                    ? "request"
                    : "requests"}
                  . Deactivate this account instead to preserve history.
                </>
              ) : (
                <>
                  This will permanently remove{" "}
                  <strong>{deleteTarget?.name}</strong> ({deleteTarget?.email})
                  and their login credentials.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>
              {deleteTarget && deleteTarget.stats.totalAssigned > 0
                ? "Close"
                : "Cancel"}
            </AlertDialogCancel>
            {deleteTarget && deleteTarget.stats.totalAssigned > 0 ? (
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  const target = deleteTarget;
                  setDeleteTarget(null);
                  setStatusTarget(target);
                }}
              >
                Deactivate instead
              </AlertDialogAction>
            ) : (
              <AlertDialogAction
                variant="destructive"
                disabled={isMutating}
                onClick={handleConfirmDelete}
              >
                {isMutating && <Loader2 className="size-4 animate-spin" />}
                Delete
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
