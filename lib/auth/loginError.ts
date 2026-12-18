/** Backend: UnauthorizedException('Please verify your email before logging in') */
export function isEmailVerificationRequiredError(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes("verify your email") &&
    (normalized.includes("logging in") || normalized.includes("log in"))
  );
}

export function loginFailureCopy(message: string): { title: string; description: string } {
  const description = message.trim() || "Please check your credentials.";
  return { title: "Sign In Failed", description };
}
