"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard, AuthSubmit, FieldError, VerificationField } from "@/components/auth/AuthCard";
import { MobileButton } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { authApi } from "@/lib/api/endpoints";

function VerifyForm() {
  const router = useRouter();
  const email = (useSearchParams().get("email") ?? "").trim();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || otp.length !== 6 || submitting || resending) return;
    setError(null);
    setSubmitting(true);
    try {
      await authApi.verifyEmail(email, otp);
      toast.success("Email verified. Sign in to play.");
      router.replace("/login");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    if (!email || resending || submitting) return;
    setResending(true);
    setError(null);
    try {
      await authApi.resendVerification(email);
      setOtp("");
      toast.success("If the account needs it, a new code is on its way.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setResending(false);
    }
  };

  if (!email) {
    return (
      <AuthCard variant="verify" title="Verify your email" description="Sign in to continue verification with your account email.">
        <MobileButton asChild><Link href="/login">Go to sign in</Link></MobileButton>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      variant="verify"
      title="Check your email"
      description={`Enter the 6-digit code we sent to ${email}.`}
      footer={<>Already verified? <Link href="/login">Sign in</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <VerificationField value={otp} onChange={setOtp} disabled={resending || submitting} invalid={!!error} />
        <FieldError message={error} />
        <AuthSubmit pending={submitting} disabled={resending || otp.length !== 6} label="Verify email" busyLabel="Verifying…" />
        <button
          type="button" onClick={() => void resend()} disabled={resending || submitting}
          className="h-11 w-full rounded-full bg-play-field text-sm font-semibold disabled:opacity-50"
        >
          {resending ? "Sending…" : "Send a new code"}
        </button>
      </form>
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return <Suspense><VerifyForm /></Suspense>;
}
