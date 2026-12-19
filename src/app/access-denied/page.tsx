import Link from "next/link";
import { ShieldAlert, Home } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { Button } from "@/components/ui/button";

export default function AccessDeniedPage() {
  return (
    <PublicLayout>
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </div>
        <p className="font-mono text-sm font-semibold text-destructive">403</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Access denied
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don&apos;t have permission to access this section of EcoCycle.
          Contact an administrator if you believe this is a mistake.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button render={<Link href="/" />}>
            <Home className="size-4" />
            Return Home
          </Button>
          <Button variant="outline" render={<Link href="/dashboard" />}>
            Go to Dashboard
          </Button>
        </div>
      </div>
    </PublicLayout>
  );
}
