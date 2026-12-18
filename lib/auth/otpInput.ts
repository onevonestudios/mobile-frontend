/** Keep only digits for a 6-digit email verification code. */
export function sanitizeOtpDigits(raw: string, length = 6): string {
  return raw.replace(/\D/g, "").slice(0, length);
}
