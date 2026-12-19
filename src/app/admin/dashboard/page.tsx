"use client";

import * as React from "react";
import {
  Users,
  UserCog,
  ClipboardList,
  Clock,
  Calendar,
  CheckCircle2,
  Scale,
  Recycle,
  Banknote,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AdminStatsResponse {
  summary: {
    totalCustomers: number;
    totalOperators: number;
    totalRequests: number;
    pendingRequests: number;
    scheduledRequests: number;
    completedRequests: number;
    totalWasteCollected: number;
    totalRecycledWaste: number;
    totalRevenue: number;
  };
  monthlyTrends: { label: string; requests: number; revenue: number }[];
  categoryDistribution: { category: string; weight: number; requests: number }[];
  recycledVsNonRecycled: { name: string; value: number }[];
  areaStats: { area: string; requests: number; weight: number }[];
  recyclingCenterPerformance: {
    center: string;
    recycledWeight: number;
    nonRecyclableWeight: number;
    itemsProcessed: number;
  }[];
  statusDistribution: { status: string; count: number }[];
}

const PALETTE = [
  "#1f7a53",
  "#2fa070",
  "#5bbf94",
  "#8fd5b6",
  "#0f5237",
  "#47788a",
  "#c27d38",
];

function EmptyChart({ message = "No data recorded yet" }: { message?: string }) {
  return (
    <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
      {message}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState<AdminStatsResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadStats = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AdminStatsResponse>("/admin/stats");
      setStats(res.data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load admin analytics"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadStats();
  }, [loadStats]);

  const hasRecycledData =
    stats?.recycledVsNonRecycled.some((item) => item.value > 0) ?? false;

  const statusChartData =
    stats?.statusDistribution.map((item) => ({
      name: item.status.replaceAll("_", " "),
      count: item.count,
    })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            EcoCycle Admin Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            Live MongoDB aggregations across pickups, revenue, service areas,
            and recycling impact.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadStats}>
          <RefreshCw className="size-3.5" />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-full" />
            ))}
          </div>
        </div>
      ) : error || !stats ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm font-medium text-destructive">
              {error ?? "Unable to load admin stats"}
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={loadStats}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                label: "Customers",
                value: stats.summary.totalCustomers,
                icon: Users,
              },
              {
                label: "Operators",
                value: stats.summary.totalOperators,
                icon: UserCog,
              },
              {
                label: "Total Requests",
                value: stats.summary.totalRequests,
                icon: ClipboardList,
              },
              {
                label: "Pending Requests",
                value: stats.summary.pendingRequests,
                icon: Clock,
              },
              {
                label: "Scheduled Requests",
                value: stats.summary.scheduledRequests,
                icon: Calendar,
              },
              {
                label: "Completed Requests",
                value: stats.summary.completedRequests,
                icon: CheckCircle2,
              },
              {
                label: "Total Waste Collected",
                value: `${stats.summary.totalWasteCollected.toFixed(1)} kg`,
                icon: Scale,
              },
              {
                label: "Total Recycled Waste",
                value: `${stats.summary.totalRecycledWaste.toFixed(1)} kg`,
                icon: Recycle,
              },
              {
                label: "Total Revenue",
                value: `৳${stats.summary.totalRevenue.toFixed(2)}`,
                icon: Banknote,
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Card key={kpi.label}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {kpi.label}
                    </CardTitle>
                    <Icon className="size-4 text-primary" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-semibold tabular-nums">
                      {kpi.value}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* 1. Monthly Requests & Revenue */}
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="text-base">
                  Monthly Requests & Revenue
                </CardTitle>
                <CardDescription>
                  Pickup volume and verified Stripe revenue by month
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.monthlyTrends.length === 0 ? (
                  <EmptyChart />
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={stats.monthlyTrends}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                        <XAxis dataKey="label" fontSize={12} />
                        <YAxis yAxisId="left" fontSize={12} allowDecimals={false} />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          fontSize={12}
                        />
                        <Tooltip />
                        <Legend />
                        <Area
                          yAxisId="left"
                          type="monotone"
                          dataKey="requests"
                          name="Requests"
                          stroke="#1f7a53"
                          fill="#1f7a53"
                          fillOpacity={0.18}
                        />
                        <Area
                          yAxisId="right"
                          type="monotone"
                          dataKey="revenue"
                          name="Revenue (BDT)"
                          stroke="#3b82f6"
                          fill="#3b82f6"
                          fillOpacity={0.12}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 2. Waste Category Distribution */}
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="text-base">
                  Waste Category Distribution
                </CardTitle>
                <CardDescription>
                  Total weight share across active categories
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.categoryDistribution.length === 0 ? (
                  <EmptyChart />
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.categoryDistribution}
                          dataKey="weight"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={92}
                          paddingAngle={2}
                        >
                          {stats.categoryDistribution.map((entry, idx) => (
                            <Cell
                              key={entry.category}
                              fill={PALETTE[idx % PALETTE.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 3. Recycled vs Non-Recycled */}
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="text-base">
                  Recycled vs Non-Recycled Waste
                </CardTitle>
                <CardDescription>
                  Material recovery split (kg) from processed items
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!hasRecycledData ? (
                  <EmptyChart message="No processed recycling data yet" />
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.recycledVsNonRecycled}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={92}
                          paddingAngle={3}
                        >
                          <Cell fill="#1f7a53" />
                          <Cell fill="#94a3b8" />
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 4. Status Distribution */}
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="text-base">
                  Request Status Distribution
                </CardTitle>
                <CardDescription>
                  Current count across every workflow stage
                </CardDescription>
              </CardHeader>
              <CardContent>
                {statusChartData.length === 0 ? (
                  <EmptyChart />
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={statusChartData}
                        layout="vertical"
                        margin={{ left: 12, right: 16 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                        <XAxis type="number" allowDecimals={false} fontSize={12} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={120}
                          fontSize={11}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          name="Requests"
                          fill="#2fa070"
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 5. Area-wise Stats */}
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="text-base">
                  Area-wise Collection Statistics
                </CardTitle>
                <CardDescription>
                  Top service areas by requests and weight (kg)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.areaStats.length === 0 ? (
                  <EmptyChart />
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.areaStats}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                        <XAxis dataKey="area" fontSize={11} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Legend />
                        <Bar
                          dataKey="requests"
                          name="Requests"
                          fill="#1f7a53"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="weight"
                          name="Weight (kg)"
                          fill="#8fd5b6"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 6. Recycling Center Performance */}
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="text-base">
                  Recycling Center Performance
                </CardTitle>
                <CardDescription>
                  Recycled vs non-recyclable kg processed per facility
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.recyclingCenterPerformance.length === 0 ? (
                  <EmptyChart message="No recycling center activity recorded yet" />
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.recyclingCenterPerformance}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                        <XAxis dataKey="center" fontSize={11} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Legend />
                        <Bar
                          dataKey="recycledWeight"
                          name="Recycled (kg)"
                          stackId="a"
                          fill="#1f7a53"
                          radius={[0, 0, 0, 0]}
                        />
                        <Bar
                          dataKey="nonRecyclableWeight"
                          name="Non-Recyclable (kg)"
                          stackId="a"
                          fill="#94a3b8"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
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
