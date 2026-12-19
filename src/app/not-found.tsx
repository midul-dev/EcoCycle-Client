import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="size-7" />
        </div>
        <p className="font-mono text-sm font-semibold text-primary">404</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The EcoCycle page you&apos;re looking for doesn&apos;t exist or may
          have been moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button render={<Link href="/" />}>
            <Home className="size-4" />
            Back to Home
          </Button>
          <Button variant="outline" render={<Link href="/waste-categories" />}>
            Browse Categories
          </Button>
        </div>
      </div>
    </PublicLayout>
  );
}
