"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  CreditCard,
  RefreshCw,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime } from "@/types/requests";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface PaymentRequestRef {
  _id: string;
  requestNumber: string;
  requestStatus: string;
  paymentStatus: string;
  finalFee: number;
}

interface PaymentRecord {
  _id: string;
  requestId: PaymentRequestRef | string;
  customerId: string;
  transactionId: string;
  stripeSessionId: string;
  stripePaymentIntentId?: string;
  amount: number;
  paymentMethod?: string;
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
  paidAt?: string;
  createdAt: string;
}

const STATUS_BADGE_CLASS: Record<PaymentRecord["status"], string> = {
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-800",
  PENDING: "border-amber-200 bg-amber-50 text-amber-800",
  FAILED: "border-rose-200 bg-rose-50 text-rose-800",
  CANCELLED: "border-border bg-muted text-muted-foreground",
};

function getRequestRef(
  ref: PaymentRequestRef | string
): PaymentRequestRef | null {
  if (typeof ref === "object" && ref !== null) return ref;
  return null;
}

function PaymentsPageContent() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");
  const sessionIdParam = searchParams.get("session_id");
  const requestIdParam = searchParams.get("requestId");

  const [payments, setPayments] = React.useState<PaymentRecord[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [verifyState, setVerifyState] = React.useState<
    "idle" | "verifying" | "verified" | "error"
  >("idle");
  const [verifyMessage, setVerifyMessage] = React.useState<string | null>(null);
  const [verifiedPayment, setVerifiedPayment] =
    React.useState<PaymentRecord | null>(null);

  const [cancelBanner, setCancelBanner] = React.useState<string | null>(null);
  const [isRetrying, setIsRetrying] = React.useState(false);

  const processedKeyRef = React.useRef<string | null>(null);

  const fetchPayments = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaymentRecord[]>("/payments/my");
      setPayments(res.data ?? []);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load payment history"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const key = `${statusParam ?? ""}:${sessionIdParam ?? ""}:${requestIdParam ?? ""}`;
    if (processedKeyRef.current === key) return;
    processedKeyRef.current = key;

    if (statusParam === "success" && sessionIdParam) {
      setVerifyState("verifying");
      setVerifyMessage(null);
      apiFetch<PaymentRecord>("/payments/verify", {
        method: "POST",
        body: JSON.stringify({ sessionId: sessionIdParam }),
      })
        .then(async (res) => {
          setVerifiedPayment(res.data);
          setVerifyState("verified");
          setVerifyMessage(
            res.message ?? "Payment verified successfully with Stripe."
          );
          await fetchPayments();
        })
        .catch(async (err) => {
          const message =
            err instanceof ApiError
              ? err.message
              : "Could not verify payment with Stripe.";
          setVerifyState("error");
          setVerifyMessage(message);
          await fetchPayments();
        });
      return;
    }

    if (statusParam === "cancelled") {
      if (requestIdParam) {
        apiFetch("/payments/cancel", {
          method: "POST",
          body: JSON.stringify({ requestId: requestIdParam }),
        })
          .then(async (res) => {
            setCancelBanner(
              res.message ??
                "Your payment was cancelled. You can retry anytime."
            );
            await fetchPayments();
          })
          .catch(async () => {
            setCancelBanner(
              "Your Stripe checkout was cancelled. You can retry payment anytime."
            );
            await fetchPayments();
          });
      } else {
        setCancelBanner(
          "Your Stripe checkout was cancelled. You can retry payment anytime."
        );
        fetchPayments();
      }
      return;
    }

    fetchPayments();
  }, [statusParam, sessionIdParam, requestIdParam, fetchPayments]);

  const handleRetryPayment = async (targetRequestId: string) => {
    setIsRetrying(true);
    try {
      const res = await apiFetch<{ url: string }>("/payments/init", {
        method: "POST",
        body: JSON.stringify({ requestId: targetRequestId }),
      });
      if (!res.data?.url) {
        throw new ApiError(502, "Checkout URL was not returned");
      }
      window.location.href = res.data.url;
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to restart payment"
      );
      setIsRetrying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
          <p className="text-sm text-muted-foreground">
            Review your EcoCycle Stripe payment history and receipts.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchPayments}>
          <RefreshCw className="size-3.5" />
          Refresh
        </Button>
      </div>

      {/* Stripe Verification Status Banner */}
      {verifyState === "verifying" && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex items-center gap-3 p-5">
            <Loader2 className="size-5 shrink-0 animate-spin text-primary" />
            <div>
              <p className="text-sm font-semibold">
                Verifying payment with Stripe...
              </p>
              <p className="text-xs text-muted-foreground">
                Please wait while EcoCycle confirms your transaction
                server-side.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {verifyState === "verified" && verifiedPayment && (
        <Card className="border-emerald-200 bg-emerald-50/70">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-emerald-950">
                  {verifyMessage || "Payment confirmed"}
                </p>
                <p className="text-xs text-emerald-900/80">
                  Paid{" "}
                  <strong className="font-mono">
                    ৳{verifiedPayment.amount.toFixed(2)}
                  </strong>{" "}
                  · TXN:{" "}
                  <strong className="font-mono">
                    {verifiedPayment.transactionId}
                  </strong>
                  {verifiedPayment.paymentMethod
                    ? ` · ${verifiedPayment.paymentMethod}`
                    : ""}
                </p>
              </div>
            </div>
            {getRequestRef(verifiedPayment.requestId) && (
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 bg-white"
                render={
                  <Link
                    href={`/dashboard/requests/${getRequestRef(verifiedPayment.requestId)!._id}`}
                  />
                }
              >
                View Request
                <ArrowRight className="size-3.5" />
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {verifyState === "error" && (
        <Card className="border-rose-200 bg-rose-50/70">
          <CardContent className="flex items-start gap-3 p-5">
            <XCircle className="mt-0.5 size-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-semibold text-rose-950">
                Payment verification failed
              </p>
              <p className="mt-0.5 text-xs text-rose-900/80">
                {verifyMessage ||
                  "We could not confirm this Stripe session. Please check your payment history or try again."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {cancelBanner && (
        <Card className="border-amber-200 bg-amber-50/70">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <XCircle className="mt-0.5 size-5 shrink-0 text-amber-700" />
              <div>
                <p className="text-sm font-semibold text-amber-950">
                  Payment cancelled
                </p>
                <p className="mt-0.5 text-xs text-amber-900/80">
                  {cancelBanner}
                </p>
              </div>
            </div>
            {requestIdParam && (
              <div className="flex shrink-0 gap-2">
                <Button
                  size="sm"
                  disabled={isRetrying}
                  onClick={() => handleRetryPayment(requestIdParam)}
                >
                  {isRetrying ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="size-3.5" />
                  )}
                  Retry Payment
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white"
                  render={<Link href={`/dashboard/requests/${requestIdParam}`} />}
                >
                  View Request
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payment History</CardTitle>
          <CardDescription>
            Every payment is verified server-side via Stripe Checkout before
            being marked Paid.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center">
              <p className="text-sm font-medium text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={fetchPayments}
              >
                Try again
              </Button>
            </div>
          ) : payments.length === 0 ? (
            <div className="rounded-lg border border-dashed py-12 text-center">
              <CreditCard className="mx-auto mb-2 size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">No payments yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Once an EcoCycle pickup is collected, you can pay securely from
                your request page.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Request #</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => {
                    const reqRef = getRequestRef(payment.requestId);
                    return (
                      <TableRow key={payment._id}>
                        <TableCell className="font-mono text-xs font-medium">
                          {payment.transactionId}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {reqRef ? (
                            <Link
                              href={`/dashboard/requests/${reqRef._id}`}
                              className="text-primary hover:underline"
                            >
                              {reqRef.requestNumber}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          {payment.paymentMethod || "STRIPE"}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                          ৳{payment.amount.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={STATUS_BADGE_CLASS[payment.status]}
                          >
                            {payment.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                          {formatDateTime(payment.paidAt ?? payment.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          {reqRef &&
                          reqRef.requestStatus === "AWAITING_PAYMENT" &&
                          reqRef.paymentStatus !== "PAID" &&
                          payment.status !== "PAID" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isRetrying}
                              onClick={() => handleRetryPayment(reqRef._id)}
                            >
                              Retry
                            </Button>
                          ) : reqRef ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              render={
                                <Link href={`/dashboard/requests/${reqRef._id}`} />
                              }
                            >
                              View
                            </Button>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function CustomerPaymentsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <PaymentsPageContent />
    </React.Suspense>
  );
}
