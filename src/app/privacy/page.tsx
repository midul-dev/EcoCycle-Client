import { PublicLayout } from "@/components/layout/public-layout";

export default function PrivacyPolicyPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              1. Information We Collect
            </h2>
            <p>
              EcoCycle collects the account details you provide during
              registration (name, email address, phone number), pickup details
              (service area, address, waste categories, weights, and optional
              uploaded photos), and payment transaction references processed
              securely through Stripe.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              2. How We Use Your Data
            </h2>
            <p>
              Your data is used strictly to schedule and fulfill waste
              collections, assign verified operators, calculate accurate fees,
              verify online payments server-side, send workflow notifications,
              and generate aggregated recycling analytics.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. Payment Security
            </h2>
            <p>
              EcoCycle never stores credit or debit card numbers on its servers.
              All card and payment details are handled directly by Stripe
              Checkout.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              4. Contact
            </h2>
            <p>
              For privacy questions or data requests, contact us at{" "}
              <a
                href="mailto:support@ecocycle.app"
                className="font-medium text-primary hover:underline"
              >
                support@ecocycle.app
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
