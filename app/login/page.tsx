"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard, AuthSubmit, EmailField, FieldError, PasswordField } from "@/components/auth/AuthCard";
import { toast } from "@/components/ui/sonner";
import { isEmailVerificationRequiredError, loginFailureCopy } from "@/lib/auth/loginError";
import { useAuth } from "@/lib/auth/AuthProvider";
import { safeNextPath } from "@/lib/auth/safeNextPath";

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace(safeNextPath(params.get("next")));
    } catch (err) {
      const message = (err as Error).message;
      if (isEmailVerificationRequiredError(message)) {
        toast.info("Verify your email", {
          description: "Enter the code we sent you, or resend a new one.",
        });
        router.push(`/verify-email?email=${encodeURIComponent(email.trim())}`);
        return;
      }
      const copy = loginFailureCopy(message);
      setError(copy.description);
      toast.error(copy.title, { description: copy.description });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      variant="login"
      title="Welcome back"
      description="Sign in to play FC Mobile. Your oneVone console account works here too."
      footer={
        <>
          New to oneVone? <Link href="/register">Create an account</Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <EmailField value={email} onChange={setEmail} />
        <PasswordField mode="login" value={password} onChange={setPassword} />
        <FieldError message={error} />
        <AuthSubmit pending={submitting} label="Sign in" busyLabel="Signing in…" />
      </form>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
