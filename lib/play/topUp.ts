import type { PaymentIntent } from "@stripe/stripe-js";

export function validTopUp(amount: number) {
  return Number.isSafeInteger(amount) && amount >= 100 && amount % 100 === 0;
}

/** Stripe accepting the payment isn't confirmation that the wallet has been credited. */
export function paymentNotice(status: PaymentIntent.Status): string | null {
  if (status === "succeeded") return "Payment received. Updating your balance…";
  if (status === "processing") return "Payment processing. Your balance will update once confirmed.";
  return null;
}
