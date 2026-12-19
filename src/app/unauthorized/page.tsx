import Link from "next/link";
import { Lock, Home } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <PublicLayout>
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <Lock className="size-7" />
        </div>
        <p className="font-mono text-sm font-semibold text-amber-700">401</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Authentication required
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please sign in with your EcoCycle account to view this page.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button render={<Link href="/login" />}>Sign In</Button>
          <Button variant="outline" render={<Link href="/" />}>
            <Home className="size-4" />
            Return Home
          </Button>
        </div>
      </div>
    </PublicLayout>
  );
}
