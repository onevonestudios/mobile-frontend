"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AuthCard, AuthSubmit, EmailField, FieldError } from "@/components/auth/AuthCard";
import { MobileButton } from "@/components/ui/button";
import { authApi } from "@/lib/api/endpoints";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      variant="recovery"
      title={sent ? "Check your inbox" : "Forgot password?"}
      description={sent ? "Check your spam folder too." : "Enter your oneVone email to get a password reset link."}
      footer={<Link href="/login">Back to sign in</Link>}
    >
      {sent ? (
        <div className="space-y-4">
          <p role="status" className="flex gap-2 rounded-2xl bg-play-lilac p-4 text-sm leading-relaxed">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
            <span className="min-w-0 [overflow-wrap:anywhere]">If there’s an account for <strong>{email.trim()}</strong>, a reset link is on its way.</span>
          </p>
          <MobileButton type="button" onClick={() => setSent(false)}>
            Try another email
          </MobileButton>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <fieldset disabled={submitting}>
            <EmailField value={email} onChange={setEmail} />
          </fieldset>
          <FieldError message={error} />
          <AuthSubmit pending={submitting} label="Send reset link" busyLabel="Sending link…" />
        </form>
      )}
    </AuthCard>
  );
}
