"use client";

import * as React from "react";
import Link from "next/link";
import {
  ClipboardList,
  Sparkles,
  Calendar,
  Truck,
  CheckCircle2,
  Scale,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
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

interface OperatorStatsResponse {
  summary: {
    totalAssigned: number;
    newRequests: number;
    scheduledRequests: number;
    collectedRequests: number;
    completedRequests: number;
    totalCollectedWeight: number;
    totalRecycledWeight: number;
    totalNonRecycledWeight: number;
  };
  categoryDistribution: { category: string; weight: number; itemCount: number }[];
  statusDistribution: { status: string; count: number }[];
  monthlyCollections: { label: string; requests: number; weight: number }[];
}

const CHART_COLORS = ["#1f7a53", "#2fa070", "#5bbf94", "#8fd5b6", "#0f5237", "#3e8e7e"];

export default function OperatorDashboardPage() {
  const [stats, setStats] = React.useState<OperatorStatsResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadStats = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch<OperatorStatsResponse>("/operator/stats");
      setStats(res.data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to load operator analytics"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadStats();
  }, [loadStats]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Operator Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Your EcoCycle assigned pickups, collected weights, and category
            breakdown.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadStats}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button size="sm" render={<Link href="/operator/requests" />}>
            View Queue <ArrowRight className="size-3.5" />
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
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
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
                  Total Assigned
                </CardTitle>
                <ClipboardList className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.totalAssigned}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  New (Needs Scheduling)
                </CardTitle>
                <Sparkles className="size-4 text-sky-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.newRequests}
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
                  Collected / In Billing
                </CardTitle>
                <Truck className="size-4 text-teal-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.collectedRequests}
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
                  Total Collected Weight
                </CardTitle>
                <Scale className="size-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums">
                  {stats.summary.totalCollectedWeight.toFixed(1)} kg
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="text-base">
                  Monthly Collections & Weight
                </CardTitle>
                <CardDescription>
                  Requests handled and actual weight collected over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.monthlyCollections.length === 0 ? (
                  <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                    No collection history yet
                  </div>
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.monthlyCollections}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                        <XAxis dataKey="label" fontSize={12} />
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
                          fill="#63b892"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="text-base">
                  Waste Category Distribution
                </CardTitle>
                <CardDescription>Weight share by material type</CardDescription>
              </CardHeader>
              <CardContent>
                {stats.categoryDistribution.length === 0 ? (
                  <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                    No category data yet
                  </div>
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
                          outerRadius={90}
                          paddingAngle={2}
                        >
                          {stats.categoryDistribution.map((entry, idx) => (
                            <Cell
                              key={entry.category}
                              fill={CHART_COLORS[idx % CHART_COLORS.length]}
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
          </div>
        </>
      )}
    </div>
  );
}
