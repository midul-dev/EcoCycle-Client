"use client";

import * as React from "react";
import Link from "next/link";
import {
  PlusCircle,
  ClipboardList,
  Clock,
  Calendar,
  CheckCircle2,
  Scale,
  CreditCard,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { apiFetch, ApiError } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import {
  formatDate,
  getAreaLabel,
  type CollectionRequestRecord,
} from "@/types/requests";
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface CustomerStatsResponse {
  summary: {
    totalRequests: number;
    pendingRequests: number;
    scheduledRequests: number;
    completedRequests: number;
    totalWasteCollected: number;
    totalRecycledWeight: number;
    totalAmountPaid: number;
  };
  statusOverview: { status: string; count: number }[];
  recentRequests: CollectionRequestRecord[];
}

export default function CustomerDashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = React.useState<CustomerStatsResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadStats = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CustomerStatsResponse>("/customer/stats");
      setStats(res.data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load dashboard stats"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadStats();
  }, [loadStats]);

  const chartData =
    stats?.statusOverview.map((item) => ({
      name: item.status.replaceAll("_", " "),
      count: item.count,
    })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back{session?.user?.name ? `, ${session.user.name}` : ""}
          </h1>
          <p className="text-sm text-muted-foreground">
            Your EcoCycle pickup activity, waste collected, and payment summary.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={loadStats}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button size="sm" render={<Link href="/dashboard/request-pickup" />}>
            <PlusCircle className="size-4" />
            Request Pickup
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : error || !stats ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm font-medium text-destructive">
              {error ?? "Unable to load stats"}
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={loadStats}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Requests
                </CardTitle>
                <ClipboardList className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.totalRequests}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Pending Action
                </CardTitle>
                <Clock className="size-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.pendingRequests}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Scheduled
                </CardTitle>
                <Calendar className="size-4 text-indigo-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.scheduledRequests}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Completed
                </CardTitle>
                <CheckCircle2 className="size-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.completedRequests}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Waste Collected
                </CardTitle>
                <Scale className="size-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.totalWasteCollected.toFixed(1)} kg
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Amount Paid
                </CardTitle>
                <CreditCard className="size-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  ৳{stats.summary.totalAmountPaid.toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="min-w-0 lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Status Overview</CardTitle>
                <CardDescription>
                  Breakdown of your EcoCycle pickup requests
                </CardDescription>
              </CardHeader>
              <CardContent>
                {chartData.length === 0 ? (
                  <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                    No request data yet
                  </div>
                ) : (
                  <div className="h-[240px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        layout="vertical"
                        margin={{ left: 10, right: 16 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                        <XAxis type="number" allowDecimals={false} fontSize={12} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={110}
                          fontSize={11}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          fill="#1f7a53"
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="min-w-0 lg:col-span-3">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Recent Requests</CardTitle>
                  <CardDescription>Your latest 5 pickups</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  render={<Link href="/dashboard/requests" />}
                >
                  View all <ArrowRight className="size-3.5" />
                </Button>
              </CardHeader>
              <CardContent>
                {stats.recentRequests.length === 0 ? (
                  <div className="rounded-lg border border-dashed py-10 text-center">
                    <p className="text-sm font-medium">No pickups yet</p>
                    <Button
                      size="sm"
                      className="mt-3"
                      render={<Link href="/dashboard/request-pickup" />}
                    >
                      Request your first pickup
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Request #</TableHead>
                          <TableHead>Area</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Payment</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stats.recentRequests.map((req) => (
                          <TableRow key={req._id}>
                            <TableCell className="font-mono text-xs font-semibold">
                              <Link
                                href={`/dashboard/requests/${req._id}`}
                                className="text-primary hover:underline"
                              >
                                {req.requestNumber}
                              </Link>
                            </TableCell>
                            <TableCell className="text-xs">
                              {getAreaLabel(req.areaId)}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              {formatDate(req.preferredDate)}
                            </TableCell>
                            <TableCell>
                              <RequestStatusBadge status={req.requestStatus} />
                            </TableCell>
                            <TableCell>
                              <PaymentStatusBadge status={req.paymentStatus} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
