"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Leaf,
  ShieldCheck,
  Scale,
  Recycle,
  CalendarCheck,
  Truck,
  CreditCard,
  CheckCircle2,
  ClipboardPlus,
  Sparkles,
  ChevronDown,
  Quote,
} from "lucide-react";
import { cn } from "cn";
import { apiFetch } from "@/lib/api";
import type { WasteCategory } from "@/types/admin";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Request Pickup",
    description:
      "Select waste categories, enter estimated weights, pick an active area, and choose a preferred time slot.",
    icon: ClipboardPlus,
  },
  {
    step: "02",
    title: "Admin Approval",
    description:
      "EcoCycle verifies your request and assigns a nearby verified field operator.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Scheduled Arrival",
    description:
      "Your operator confirms the exact pickup date and time window so you always know when to expect them.",
    icon: CalendarCheck,
  },
  {
    step: "04",
    title: "Weigh & Pay Securely",
    description:
      "Items are weighed at your doorstep using locked unit prices. Pay the exact final fee online via Stripe.",
    icon: CreditCard,
  },
  {
    step: "05",
    title: "Verified Recycling",
    description:
      "Collected waste is sorted at partner recycling centers into recyclable and non-recyclable streams.",
    icon: Recycle,
  },
] as const;

const WHY_CHOOSE_ITEMS = [
  {
    title: "Locked, Transparent Pricing",
    description:
      "Per-kilogram prices are snapshotted when you submit your request—final fees strictly reflect actual weighed items.",
    icon: Scale,
  },
  {
    title: "Verified Doorstep Operators",
    description:
      "Trained EcoCycle operators confirm pickup windows and upload collection proof for every completed job.",
    icon: Truck,
  },
  {
    title: "Secure Stripe Checkout",
    description:
      "Every online payment is verified server-side via Stripe Checkout so your invoices and receipts stay accurate.",
    icon: ShieldCheck,
  },
  {
    title: "Tracked Recycling Outcomes",
    description:
      "Every kilogram is logged at partner material recovery centers instead of vanishing into mixed landfills.",
    icon: Recycle,
  },
] as const;

const AWARENESS_TIPS = [
  {
    title: "Rinse before you store",
    body: "Quickly rinsing plastic bottles and metal cans keeps odors down and preserves fiber and resin quality for recycling.",
  },
  {
    title: "Keep paper dry & flat",
    body: "Flatten cardboard boxes and keep newspapers away from kitchen moisture—wet paper cannot be pulped cleanly.",
  },
  {
    title: "Separate e-waste safely",
    body: "Keep chargers, cables, and small electronics apart from household bins to prevent battery leaks and recover metals.",
  },
] as const;

const IMPACT_HIGHLIGHTS = [
  {
    label: "Waste Stream Tracking",
    value: "100%",
    note: "Every collected item weighed and logged",
  },
  {
    label: "Pickup Workflow Stages",
    value: "5 Steps",
    note: "From doorstep request to verified recycling",
  },
  {
    label: "Price Transparency",
    value: "Locked",
    note: "Unit rates frozen at request submission",
  },
  {
    label: "EcoCycle AI Support",
    value: "24/7",
    note: "Instant sorting & category guidance",
  },
] as const;

const TESTIMONIALS = [
  {
    quote:
      "Having operators confirm the exact time slot and weigh our recyclables at the door made household sorting effortless.",
    author: "Nadia Rahman",
    role: "Household Customer, Dhanmondi",
  },
  {
    quote:
      "Our small studio books monthly cardboard and e-waste pickups in minutes, and every Stripe receipt is stored in one place.",
    author: "Tanvir Hossain",
    role: "Office Manager, Banani",
  },
  {
    quote:
      "Seeing the breakdown of recyclable vs non-recyclable waste keeps our whole apartment building motivated to sort better.",
    author: "Farhana Karim",
    role: "Community Coordinator, Uttara",
  },
] as const;

const FAQS = [
  {
    question: "How is my final pickup fee calculated?",
    answer:
      "When you submit a pickup request, EcoCycle locks each category's per-kilogram price. During pickup, the operator records the actual weight, and the server calculates finalFee = sum(actualWeight × locked unitPrice). Operators cannot edit prices.",
  },
  {
    question: "Can I cancel a pickup request after submitting it?",
    answer:
      "Yes. You can cancel directly from your request detail page anytime while the status is Requested, Approved, or Scheduled.",
  },
  {
    question: "When and how do I pay?",
    answer:
      "Once your waste is weighed and collected, the request moves to Awaiting Payment. Click 'Pay Now' to complete secure payment via Stripe Checkout.",
  },
  {
    question: "What areas does EcoCycle currently serve?",
    answer:
      "Supported pickup zones are managed dynamically inside EcoCycle. Start a pickup request to see every active service area available in your city.",
  },
] as const;

export function HomeContent() {
  const [categories, setCategories] = React.useState<WasteCategory[]>([]);
  const [isLoadingCats, setIsLoadingCats] = React.useState(true);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  React.useEffect(() => {
    apiFetch<WasteCategory[]>("/categories/active", { requireAuth: false })
      .then((res) => setCategories(res.data ?? []))
      .catch(() => setCategories([]))
      .finally(() => setIsLoadingCats(false));
  }, []);

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary/[0.06] via-background to-background">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-7"
          >
            <Badge
              variant="secondary"
              className="gap-1.5 border border-primary/20 bg-primary/10 px-3 py-1 text-primary"
            >
              <Sparkles className="size-3.5" />
              Smart Waste Collection &amp; Recycling
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Turn household waste into tracked, verified recycling.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              EcoCycle connects homes and offices with verified doorstep
              collection operators, locked transparent pricing, secure Stripe
              billing, and end-to-end recycling accountability.
            </p>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <Button size="lg" render={<Link href="/dashboard/request-pickup" />}>
                Request Waste Pickup
                <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                render={<Link href="/services" />}
              >
                Explore Services
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-primary" />
                Locked unit pricing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-primary" />
                Verified operators
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-primary" />
                Secure Stripe Checkout
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <Leaf className="size-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Live Pickup Flow</p>
                    <p className="text-xs text-muted-foreground">
                      Example request: ECO-2026-0001
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="border-primary/30 text-primary">
                  Tracked
                </Badge>
              </div>
              <div className="space-y-3">
                {[
                  { label: "Request Submitted", detail: "Prices locked instantly" },
                  { label: "Operator Assigned", detail: "Verified field pickup" },
                  { label: "Schedule Confirmed", detail: "Exact date & time window" },
                  { label: "Weighed & Billed", detail: "Pay online via Stripe" },
                  { label: "Recycled & Verified", detail: "Logged at partner center" },
                ].map((row, idx) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex size-6 items-center justify-center rounded-full bg-primary/15 font-mono text-[11px] font-semibold text-primary">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{row.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {row.detail}
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Dynamic Active Waste Categories */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Accepted Waste Categories
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Loaded live from EcoCycle&apos;s active recycling catalog with
              current per-kilogram pricing.
            </p>
          </div>
          <Button variant="outline" render={<Link href="/waste-categories" />}>
            View All Categories
            <ArrowRight className="size-4" />
          </Button>
        </div>

        {isLoadingCats ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-xl" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed bg-muted/20 p-10 text-center">
            <Recycle className="mx-auto mb-2 size-8 text-primary/70" />
            <p className="text-sm font-medium">
              Active waste categories will appear here once configured.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Admins can add categories from the EcoCycle Admin Console.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat._id}
                href="/waste-categories"
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <div className="relative h-44 w-full overflow-hidden bg-muted">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <Badge className="absolute right-3 bottom-3 font-mono text-xs tabular-nums">
                    ৳{cat.pricePerKg.toFixed(2)}/kg
                  </Badge>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3 className="text-base font-semibold group-hover:text-primary">
                    {cat.name}
                  </h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {cat.description}
                  </p>
                  {cat.acceptedExamples?.length > 0 && (
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                      {cat.acceptedExamples.slice(0, 3).map((ex) => (
                        <Badge
                          key={ex}
                          variant="secondary"
                          className="text-[11px] font-normal"
                        >
                          {ex}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Why Choose Us */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Why choose EcoCycle
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Built for households, apartments, and offices that want reliable
              pickups and real recycling accountability.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                  <h3 className="text-base font-semibold">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. How It Works (5-Step Flow) */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            How EcoCycle works
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            A predictable five-step workflow from your doorstep to a verified
            recycling center.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col rounded-xl border border-border bg-card p-5"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-primary">
                    STEP {item.step}
                  </span>
                  <Icon className="size-4 text-muted-foreground" />
                </div>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Recycling Awareness */}
      <section className="border-y border-border bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8">
          <div className="space-y-4 lg:col-span-5">
            <Badge
              variant="outline"
              className="border-primary-foreground/30 text-primary-foreground"
            >
              Recycling Awareness
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Better sorting at home multiplies what can be recycled.
            </h2>
            <p className="text-sm leading-relaxed opacity-90 sm:text-base">
              Clean, separated materials stay out of landfills and retain value
              at partner recovery facilities. Use the EcoCycle AI assistant
              anytime for instant sorting tips.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
            {AWARENESS_TIPS.map((tip) => (
              <div
                key={tip.title}
                className="rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 p-5 backdrop-blur-xs"
              >
                <h3 className="text-sm font-semibold">{tip.title}</h3>
                <p className="mt-2 text-xs leading-relaxed opacity-90">
                  {tip.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Environmental Impact */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {IMPACT_HIGHLIGHTS.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-border bg-card p-6 text-center"
            >
              <p className="text-3xl font-semibold tracking-tight text-primary">
                {item.value}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-foreground">
                {item.label}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{item.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Testimonials & FAQ */}
      <section className="border-t border-border bg-muted/25">
        <div className="mx-auto max-w-7xl space-y-16 px-4 py-16 sm:px-6 md:py-20 lg:px-8">
          <div>
            <div className="max-w-xl space-y-1.5">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Trusted by communities
              </h2>
              <p className="text-sm text-muted-foreground">
                How residents and offices use EcoCycle every week.
              </p>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {TESTIMONIALS.map((t) => (
                <div
                  key={t.author}
                  className="flex flex-col rounded-xl border border-border bg-card p-6"
                >
                  <Quote className="mb-3 size-5 text-primary/60" />
                  <p className="flex-1 text-sm leading-relaxed text-foreground">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="mt-5 border-t border-border pt-3">
                    <p className="text-sm font-semibold">{t.author}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-4">
              <h2 className="text-2xl font-semibold tracking-tight">
                Frequently asked questions
              </h2>
              <p className="text-sm text-muted-foreground">
                Everything you need to know about EcoCycle pickups, pricing, and
                Stripe payments.
              </p>
            </div>
            <div className="space-y-3 lg:col-span-8">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.question}
                    className="overflow-hidden rounded-xl border border-border bg-card"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-border/60 px-5 py-3.5 text-sm leading-relaxed text-muted-foreground">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
