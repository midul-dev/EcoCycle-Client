"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Recycle, CheckCircle2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { WasteCategory } from "@/types/admin";
import { PublicLayout } from "@/components/layout/public-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function ServicesPage() {
  const [categories, setCategories] = React.useState<WasteCategory[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    apiFetch<WasteCategory[]>("/categories/active", { requireAuth: false })
      .then((res) => setCategories(res.data ?? []))
      .catch((err) =>
        setError(
          err instanceof ApiError ? err.message : "Unable to load services"
        )
      )
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <PublicLayout>
      <section className="border-b border-border bg-muted/25">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <Badge variant="secondary" className="mb-3">
            EcoCycle Collection Services
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Doorstep pickup tailored to every waste stream
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Our services are powered directly by EcoCycle&apos;s active waste
            categories. Choose the materials you want collected, lock in your
            rate, and track recycling outcomes online.
          </p>
          <div className="mt-6">
            <Button size="lg" render={<Link href="/dashboard/request-pickup" />}>
              Request Pickup
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-full rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-destructive">
            {error}
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-xl border border-dashed p-12 text-center">
            <Recycle className="mx-auto mb-2 size-8 text-muted-foreground/60" />
            <p className="text-sm font-medium">
              No active collection services are published yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs"
              >
                <div className="relative h-44 w-full overflow-hidden bg-muted">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover"
                  />
                  <Badge className="absolute right-3 bottom-3 font-mono text-xs tabular-nums">
                    ৳{cat.pricePerKg.toFixed(2)}/kg
                  </Badge>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-semibold">
                    {cat.name} Collection
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {cat.description}
                  </p>
                  {cat.acceptedExamples?.length > 0 && (
                    <ul className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                      {cat.acceptedExamples.slice(0, 4).map((example) => (
                        <li key={example} className="flex items-center gap-2">
                          <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
                          <span>{example}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto pt-5">
                    <Button
                      className="w-full"
                      render={<Link href="/dashboard/request-pickup" />}
                    >
                      Request Pickup
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
