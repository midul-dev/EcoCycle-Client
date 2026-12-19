"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Leaf, Loader2, Eye, EyeOff, LogIn } from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";
import { getRoleDashboardPath } from "@/lib/auth-redirect";
import { PublicLayout } from "@/components/layout/public-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.18 7.18 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@ecocycle.com", pass: "Admin@123" },
  { label: "Operator", email: "operator@ecocycle.com", pass: "Operator@123" },
  { label: "Customer", email: "customer@ecocycle.com", pass: "Customer@123" },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [showPassword, setShowPassword] = React.useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  React.useEffect(() => {
    if (!isPending && session?.user) {
      const role = (session.user as { role?: string }).role;
      router.replace(getRoleDashboardPath(role));
    }
  }, [isPending, session, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    const result = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      const message = result.error.message ?? "Invalid email or password";
      setFormError(message);
      toast.error(message);
      return;
    }

    const freshSession = await authClient.getSession();
    const user = freshSession.data?.user ?? result.data?.user;
    const isActive = (user as { isActive?: boolean } | undefined)?.isActive !== false;

    if (!isActive) {
      await authClient.signOut();
      const message =
        "Your EcoCycle account has been deactivated. Contact an administrator.";
      setFormError(message);
      toast.error(message);
      return;
    }

    const role = (user as { role?: string } | undefined)?.role;
    toast.success("Signed in to EcoCycle");
    router.replace(getRoleDashboardPath(role));
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setIsGoogleLoading(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });
      if (result?.error) {
        const message =
          result.error.message ?? "Could not start Google sign-in";
        setFormError(message);
        toast.error(message);
        setIsGoogleLoading(false);
      }
    } catch {
      const message = "Google sign-in failed. Please try again.";
      setFormError(message);
      toast.error(message);
      setIsGoogleLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
        <Card className="shadow-sm">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Leaf className="size-5" />
            </div>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              Sign in to EcoCycle
            </CardTitle>
            <CardDescription>
              Access your pickups, recycling dashboard, or operations portal.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isGoogleLoading || isSubmitting}
              onClick={handleGoogleSignIn}
            >
              {isGoogleLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              Continue with Google
            </Button>

            <div className="relative flex items-center py-1">
              <Separator className="flex-1" />
              <span className="px-3 text-xs text-muted-foreground">
                or sign in with email
              </span>
              <Separator className="flex-1" />
            </div>

            {formError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="pr-9"
                    aria-invalid={Boolean(errors.password)}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting || isGoogleLoading}
              >
                {isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogIn className="size-4" />
                )}
                Sign In
              </Button>
            </form>

            <div className="rounded-lg border border-border/80 bg-muted/30 p-3">
              <p className="mb-2 text-[11px] font-medium text-muted-foreground">
                Quick-fill demo accounts (after running <code>seed:demo</code>):
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {DEMO_ACCOUNTS.map((demo) => (
                  <Button
                    key={demo.label}
                    type="button"
                    variant="outline"
                    size="xs"
                    className="text-xs"
                    onClick={() => {
                      setValue("email", demo.email, { shouldValidate: true });
                      setValue("password", demo.pass, { shouldValidate: true });
                      setFormError(null);
                    }}
                  >
                    {demo.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>

          <CardFooter className="justify-center border-t bg-muted/20 py-4 text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="ml-1 font-medium text-primary hover:underline"
            >
              Create account
            </Link>
          </CardFooter>
        </Card>
      </div>
    </PublicLayout>
  );
}
