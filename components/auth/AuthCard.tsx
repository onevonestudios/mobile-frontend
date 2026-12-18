"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2, LockKeyhole, Mail } from "lucide-react";
import { PlayArt, spring } from "@/components/play/PlayMotion";
import { MobileButton } from "@/components/ui/button";
import { Input, mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { sanitizeOtpDigits } from "@/lib/auth/otpInput";

const styles = {
  login: { art: "jersey", color: "bg-play-blue" },
  register: { art: "cup", color: "bg-play-mint" },
  verify: { art: "mail", color: "bg-play-peach" },
  recovery: { art: "mail", color: "bg-play-lilac" },
} as const;

export function AuthCard({
  variant = "login", title, description, children, footer,
}: {
  variant?: keyof typeof styles;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { art, color } = styles[variant];
  const reduced = useReducedMotion();
  return (
    <div className="space-y-4 text-play-ink">
      <div className={`flex items-center justify-between gap-2 rounded-play p-5 ${color}`}>
        <div className="min-w-0">
          <h1 className="text-[clamp(1.5rem,6.6vw,1.875rem)] font-bold leading-tight tracking-tight">{title}</h1>
          {description && <p className="mt-2 text-[13px] leading-relaxed [overflow-wrap:anywhere]">{description}</p>}
        </div>
        <PlayArt name={art} className="-mr-2 w-[33%] max-w-32 shrink-0" />
      </div>
      <motion.div
        initial={reduced ? false : { y: 12 }} animate={{ y: 0 }} transition={spring}
        className="rounded-play bg-white p-5"
      >
        {children}
      </motion.div>
      {footer && <p className="text-center text-sm text-play-muted [&_a]:font-semibold [&_a]:text-play-link [&_a]:underline [&_a]:underline-offset-4">{footer}</p>}
    </div>
  );
}

type FieldProps = { value: string; onChange: (value: string) => void };
const fieldStyle = `${mobileField} pl-11`;
const iconStyle = "pointer-events-none absolute left-4 top-1/2 z-10 size-4 -translate-y-1/2 text-play-muted";

export function EmailField({ value, onChange }: FieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="email">Email address</Label>
      <div className="relative">
        <Mail aria-hidden className={iconStyle} />
        <Input
          id="email" name="email" type="email" autoComplete="email" required
          autoCapitalize="none" spellCheck={false} placeholder="you@example.com"
          value={value} onChange={(e) => onChange(e.target.value)} className={fieldStyle}
        />
      </div>
    </div>
  );
}

export function PasswordField({ value, onChange, mode }: FieldProps & { mode: "login" | "register" | "reset" }) {
  const current = mode === "login";
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <Label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</Label>
        {current && (
          <Link href="/forgot-password" className="py-1 text-xs font-semibold text-play-link underline underline-offset-4">
            Forgot password?
          </Link>
        )}
      </div>
      <div className="relative">
        <LockKeyhole aria-hidden className={iconStyle} />
        <PasswordInput
          id="password" name="password" required placeholder="••••••••"
          autoComplete={current ? "current-password" : "new-password"}
          minLength={current ? undefined : 8} aria-describedby={current ? undefined : "password-hint"}
          value={value} onChange={(e) => onChange(e.target.value)} className={`${fieldStyle} pr-11`}
        />
      </div>
      {!current && <p id="password-hint" className="text-xs leading-relaxed text-play-muted">At least 8 characters with a letter and a number.</p>}
    </div>
  );
}

export function VerificationField({ value, onChange, disabled, invalid }: FieldProps & { disabled: boolean; invalid: boolean }) {
  return (
    <div className="space-y-3">
      <Label htmlFor="otp">Verification code</Label>
      <Input
        id="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
        required autoFocus placeholder="000000" value={value}
        disabled={disabled} aria-describedby="otp-hint" aria-invalid={invalid}
        onChange={(e) => onChange(sanitizeOtpDigits(e.target.value))}
        className="h-16 rounded-2xl border-transparent bg-play-field text-center font-mono text-2xl font-semibold tracking-[0.42em] placeholder:text-play-muted md:text-2xl"
      />
      <div aria-hidden className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} className={`h-1.5 rounded-full motion-safe:transition-colors ${index < value.length ? "bg-play-link" : "bg-black/10"}`} />
        ))}
      </div>
      <p id="otp-hint" className="text-xs text-play-muted">No code yet? Check your spam folder.</p>
    </div>
  );
}

export function AuthSubmit({ pending, disabled, label, busyLabel }: {
  pending: boolean; disabled?: boolean; label: string; busyLabel: string;
}) {
  return (
    <MobileButton type="submit" disabled={pending || disabled} aria-busy={pending}>
      {pending ? <><Loader2 className="motion-safe:animate-spin" />{busyLabel}</> : <>{label}<ArrowRight /></>}
    </MobileButton>
  );
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 [overflow-wrap:anywhere]">{message}</p>;
}
