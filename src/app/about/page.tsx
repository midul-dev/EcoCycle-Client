import Link from "next/link";
import { Leaf, Target, ShieldCheck, Recycle, ArrowRight } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AboutPage() {
  return (
    <PublicLayout>
      <section className="border-b border-border bg-muted/25">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <Badge variant="secondary" className="mb-3">
            About EcoCycle
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Making responsible recycling effortless and accountable.
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
            EcoCycle is a smart waste collection and recycling platform built to
            replace guesswork with structured doorstep pickups, fair locked
            pricing, verified field operations, and transparent material
            recovery tracking.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Target,
              title: "Our Mission",
              body: "Divert recyclable materials from mixed landfills by giving households and offices a dependable, digital pickup service.",
            },
            {
              icon: ShieldCheck,
              title: "Our Standard",
              body: "Every request tracks operator assignment, actual weighed amounts, Stripe-verified payments, and recycling outcomes.",
            },
            {
              icon: Recycle,
              title: "Our Vision",
              body: "Connected urban neighborhoods where every kilogram of plastic, paper, metal, and e-waste is routed to the right recovery center.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-xl border border-border bg-card p-6"
              >
                <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <h2 className="text-base font-semibold">{card.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {card.body}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-primary p-8 text-primary-foreground sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-sm font-medium opacity-90">
              <Leaf className="size-4" />
              Ready to recycle with EcoCycle?
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Schedule your next doorstep pickup in minutes.
            </h2>
          </div>
          <Button
            size="lg"
            variant="secondary"
            className="shrink-0"
            render={<Link href="/dashboard/request-pickup" />}
          >
            Request Pickup
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
}
