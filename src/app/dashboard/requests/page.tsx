"use client";

import * as React from "react";
import Link from "next/link";
import {
  PlusCircle,
  Search,
  Eye,
  RefreshCw,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { PaginationMeta } from "@/types/admin";
import {
  REQUEST_STATUSES,
  formatDate,
  getAreaLabel,
  type CollectionRequestRecord,
} from "@/types/requests";
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export default function CustomerRequestsPage() {
  const [requests, setRequests] = React.useState<CollectionRequestRecord[]>([]);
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
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [sort, setSort] = React.useState("newest");
  const [page, setPage] = React.useState(1);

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
        sort,
      });
      if (search) params.set("search", search);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await apiFetch<CollectionRequestRecord[]>(
        `/requests/my?${params.toString()}`
      );
      setRequests(res.data ?? []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load your requests"
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, search, statusFilter, sort]);

  React.useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Requests</h1>
          <p className="text-sm text-muted-foreground">
            Track every EcoCycle pickup request and review collection fees.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchRequests}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button render={<Link href="/dashboard/request-pickup" />}>
            <PlusCircle className="size-4" />
            New Pickup
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Pickup History</CardTitle>
            <CardDescription>
              Showing {requests.length} of {pagination.total} request
              {pagination.total === 1 ? "" : "s"}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search ECO-..."
                className="w-full pl-8 sm:w-44"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value ?? "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {REQUEST_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sort}
              onValueChange={(value) => {
                setSort(value ?? "newest");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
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
                onClick={fetchRequests}
              >
                Try again
              </Button>
            </div>
          ) : requests.length === 0 ? (
            <div className="rounded-lg border border-dashed py-12 text-center">
              <ClipboardList className="mx-auto mb-2 size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">No pickup requests found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {search || statusFilter !== "all"
                  ? "Try clearing your search or status filter."
                  : "Submit your first EcoCycle pickup request to get started."}
              </p>
              {!search && statusFilter === "all" && (
                <Button
                  size="sm"
                  className="mt-4"
                  render={<Link href="/dashboard/request-pickup" />}
                >
                  <PlusCircle className="size-4" />
                  Request Pickup
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Request #</TableHead>
                      <TableHead>Area</TableHead>
                      <TableHead>Preferred Date</TableHead>
                      <TableHead className="text-right">Est. / Final Fee</TableHead>
                      <TableHead>Request Status</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request._id}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {request.requestNumber}
                        </TableCell>
                        <TableCell className="text-sm">
                          {getAreaLabel(request.areaId)}
                        </TableCell>
                        <TableCell className="text-sm whitespace-nowrap">
                          {formatDate(request.preferredDate)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums">
                          {request.finalFee > 0 ? (
                            <span className="font-semibold text-foreground">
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
                          <Button
                            variant="ghost"
                            size="sm"
                            render={
                              <Link href={`/dashboard/requests/${request._id}`} />
                            }
                          >
                            <Eye className="size-4" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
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
    </div>
  );
}
