"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AuthCard, AuthSubmit, FieldError, PasswordField } from "@/components/auth/AuthCard";
import { MobileButton } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { authApi } from "@/lib/api/endpoints";

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authApi.resetPassword(token, password);
      toast.success("Password updated. Sign in with your new password.");
      router.replace("/login");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthCard variant="recovery" title="Incomplete link" description="Use the full link in your email or request another one.">
        <MobileButton asChild><Link href="/forgot-password">Request a new link</Link></MobileButton>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      variant="recovery" title="New password"
      description="Choose a new password for your oneVone account."
      footer={<Link href="/forgot-password">Request another link</Link>}
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <PasswordField mode="reset" value={password} onChange={setPassword} />
        <FieldError message={error} />
        <AuthSubmit pending={submitting} label="Update password" busyLabel="Updating password…" />
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
