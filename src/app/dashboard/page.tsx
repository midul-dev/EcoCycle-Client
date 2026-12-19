"use client";

import Link from "next/link";
import { PlusCircle, ClipboardList, User, ArrowRight } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function CustomerDashboardPage() {
  const { data: session } = useSession();

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back{session?.user?.name ? `, ${session.user.name}` : ""}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Manage your EcoCycle waste pickups, track collection progress, and
          update your account details.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button render={<Link href="/dashboard/request-pickup" />}>
            <PlusCircle className="size-4" />
            Request a Pickup
          </Button>
          <Button
            variant="outline"
            render={<Link href="/dashboard/requests" />}
          >
            <ClipboardList className="size-4" />
            View My Requests
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <PlusCircle className="mb-1 size-5 text-primary" />
            <CardTitle className="text-base">Schedule Pickup</CardTitle>
            <CardDescription>
              Pick waste categories, estimate weights, and choose your preferred
              time slot.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="ghost"
              size="sm"
              className="px-0 text-primary"
              render={<Link href="/dashboard/request-pickup" />}
            >
              Start request <ArrowRight className="size-3.5" />
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <ClipboardList className="mb-1 size-5 text-primary" />
            <CardTitle className="text-base">Track Status</CardTitle>
            <CardDescription>
              Follow every request from submission to approval, collection, and
              billing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="ghost"
              size="sm"
              className="px-0 text-primary"
              render={<Link href="/dashboard/requests" />}
            >
              Open requests <ArrowRight className="size-3.5" />
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <User className="mb-1 size-5 text-primary" />
            <CardTitle className="text-base">Account Profile</CardTitle>
            <CardDescription>
              Keep your EcoCycle contact name and phone number up to date for
              operators.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="ghost"
              size="sm"
              className="px-0 text-primary"
              render={<Link href="/dashboard/profile" />}
            >
              Edit profile <ArrowRight className="size-3.5" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
