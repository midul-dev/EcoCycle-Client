import { PublicLayout } from "@/components/layout/public-layout";

export default function TermsPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              1. Pickup Requests &amp; Pricing
            </h2>
            <p>
              When you submit a pickup request on EcoCycle, the unit price per
              kilogram for each selected waste category is locked. Estimated
              fees are informational only; final fees are calculated strictly by
              the backend as the sum of actual collected weights multiplied by
              the locked unit prices.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              2. Cancellations &amp; Rejections
            </h2>
            <p>
              Customers may cancel pickup requests while their status is
              Requested, Approved, or Scheduled. EcoCycle administrators may
              reject requests prior to collection with a written reason.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. Payments
            </h2>
            <p>
              Payments become due once a pickup is weighed and transitioned to
              Awaiting Payment. All payments must be completed via Stripe
              Checkout and verified server-side before recycling completion.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              4. Prohibited Materials
            </h2>
            <p>
              Customers may only submit waste belonging to active EcoCycle
              categories. Hazardous, medical, or explosive materials are strictly
              prohibited.
            </p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
