"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthCard, AuthSubmit, EmailField, FieldError, PasswordField } from "@/components/auth/AuthCard";
import { authApi } from "@/lib/api/endpoints";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authApi.register(email.trim(), password);
      router.push(`/verify-email?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      variant="register"
      title="Join oneVone"
      description="Create your account to play ranked FC Mobile matches. We’ll email you a verification code."
      footer={
        <>
          Already have an account? <Link href="/login">Sign in</Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <EmailField value={email} onChange={setEmail} />
        <PasswordField mode="register" value={password} onChange={setPassword} />
        <FieldError message={error} />
        <AuthSubmit pending={submitting} label="Create account" busyLabel="Creating account…" />
      </form>
    </AuthCard>
  );
}
