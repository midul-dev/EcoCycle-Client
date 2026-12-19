"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, ArrowRight, Recycle, CheckCircle2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { WasteCategory } from "@/types/admin";
import { PublicLayout } from "@/components/layout/public-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function WasteCategoriesContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [categories, setCategories] = React.useState<WasteCategory[]>([]);
  const [search, setSearch] = React.useState(initialQuery);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<WasteCategory | null>(null);

  React.useEffect(() => {
    apiFetch<WasteCategory[]>("/categories/active", { requireAuth: false })
      .then((res) => setCategories(res.data ?? []))
      .catch((err) =>
        setError(
          err instanceof ApiError ? err.message : "Failed to load categories"
        )
      )
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.acceptedExamples?.some((ex) => ex.toLowerCase().includes(q))
    );
  }, [categories, search]);

  return (
    <>
      <section className="border-b border-border bg-muted/25">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-14 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="mb-3">
              EcoCycle Catalog
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Waste Categories &amp; Pricing
            </h1>
            <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
              Browse every active material accepted by EcoCycle, review examples
              of accepted items, and see locked per-kilogram pickup rates.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search category or item..."
              className="pl-9"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-full rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-destructive">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed p-12 text-center">
            <Recycle className="mx-auto mb-2 size-8 text-muted-foreground/60" />
            <p className="text-sm font-medium">No matching categories found</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try a different keyword or clear the search filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((cat) => (
              <div
                key={cat._id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-sm"
              >
                <div className="relative h-48 w-full overflow-hidden bg-muted">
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
                  <h2 className="text-lg font-semibold">{cat.name}</h2>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                    {cat.description}
                  </p>
                  {cat.acceptedExamples?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {cat.acceptedExamples.slice(0, 3).map((ex) => (
                        <Badge
                          key={ex}
                          variant="secondary"
                          className="text-xs font-normal"
                        >
                          {ex}
                        </Badge>
                      ))}
                      {cat.acceptedExamples.length > 3 && (
                        <Badge variant="outline" className="text-xs font-normal">
                          +{cat.acceptedExamples.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}
                  <div className="mt-auto flex items-center gap-2 pt-5">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setSelected(cat)}
                    >
                      Details
                    </Button>
                    <Button
                      className="flex-1"
                      render={<Link href="/dashboard/request-pickup" />}
                    >
                      Request Pickup
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {selected && (
            <>
              <div className="relative -mx-4 -mt-4 mb-2 h-52 overflow-hidden bg-muted">
                <img
                  src={selected.image}
                  alt={selected.name}
                  className="h-full w-full object-cover"
                />
                <Badge className="absolute right-3 bottom-3 font-mono text-xs tabular-nums">
                  ৳{selected.pricePerKg.toFixed(2)} / kg
                </Badge>
              </div>
              <DialogHeader>
                <DialogTitle>{selected.name}</DialogTitle>
                <DialogDescription>{selected.description}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <p className="text-sm font-semibold">Accepted examples</p>
                {selected.acceptedExamples?.length > 0 ? (
                  <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                    {selected.acceptedExamples.map((ex) => (
                      <li key={ex} className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 shrink-0 text-primary" />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Standard items matching this category description are
                    accepted.
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelected(null)}>
                  Close
                </Button>
                <Button render={<Link href="/dashboard/request-pickup" />}>
                  Request Pickup
                  <ArrowRight className="size-4" />
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function WasteCategoriesPage() {
  return (
    <PublicLayout>
      <React.Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-14">
            <Skeleton className="h-10 w-64" />
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              <Skeleton className="h-72 w-full" />
              <Skeleton className="h-72 w-full" />
              <Skeleton className="h-72 w-full" />
            </div>
          </div>
        }
      >
        <WasteCategoriesContent />
      </React.Suspense>
    </PublicLayout>
  );
}
