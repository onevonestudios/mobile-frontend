"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { motion } from "framer-motion";
import { Loader2, ArrowRight, AlertCircle } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { WalletBalance, TopUpChoices } from "@/components/play/WalletCards";
import { spring } from "@/components/play/PlayMotion";
import { MobileButton } from "@/components/ui/button";
import { Input, mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi } from "@/lib/api/endpoints";
import { STATUS_KEY } from "@/lib/play/queryKeys";
import { paymentNotice, validTopUp } from "@/lib/play/topUp";
import { Skeleton } from "@/components/ui/skeleton";

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY 
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) 
  : null;

function StripeCheckoutForm({
  onSuccess,
  onCancel,
}: {
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
      });
      if (error) {
        toast.error(error.message || "Payment failed");
        return;
      }
      const notice = paymentNotice(paymentIntent.status);
      if (!notice) {
        toast.error("Payment isn’t complete. Please check your payment details.");
        return;
      }
      toast.info(notice);
      onSuccess();
    } catch {
      toast.error("Payment failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-xl border border-border/50 bg-card p-4">
        <PaymentElement options={{ layout: "tabs" }} />
      </div>
      
      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
        <MobileButton
          type="button"
          tone="secondary"
          onClick={onCancel}
          disabled={isSubmitting}
          className="sm:flex-1"
        >
          Cancel
        </MobileButton>
        <MobileButton
          type="submit"
          disabled={!stripe || !elements || isSubmitting}
          className="sm:flex-1"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="motion-safe:animate-spin" />
              Processing...
            </>
          ) : (
            "Pay now"
          )}
        </MobileButton>
      </div>
    </form>
  );
}

function WalletScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: STATUS_KEY, queryFn: fcMobileApi.status });

  const [amountNaira, setAmountNaira] = useState("1000");
  const [checkout, setCheckout] = useState<{ clientSecret: string; amountNaira: number } | null>(null);

  const createIntent = useMutation({
    mutationFn: (amount: number) => fcMobileApi.addFunds(amount),
    onSuccess: ({ clientSecret, amountNaira }) => setCheckout({ clientSecret, amountNaira }),
    onError: (err: Error) => toast.error(err.message),
  });

  if (!status.data) {
    return status.isError ? (
      <MobileButton onClick={() => void status.refetch()}>Couldn’t load wallet. Retry</MobileButton>
    ) : <Skeleton className="h-64 w-full rounded-play" />;
  }

  const handleStartPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(amountNaira);
    if (!validTopUp(amount)) {
      toast.error("Enter a multiple of ₦100.");
      return;
    }
    if (!createIntent.isPending && stripePromise) createIntent.mutate(amount);
  };

  const handleSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    router.replace("/play");
  };

  return (
    <div className="space-y-4 text-play-ink">
      <h1 className="text-2xl font-bold tracking-tight">My wallet</h1>
      <WalletBalance coins={status.data.balanceCoins} price={status.data.prices.dayPassCoins} active={status.data.hasDayPass} />
      <section className="rounded-play bg-white p-5">
        <h2 className="text-lg font-bold tracking-tight">
          {checkout ? `Pay ₦${checkout.amountNaira.toLocaleString("en-NG")}` : "Top up coins"}
        </h2>
        <p className="mt-1 text-sm text-play-muted">Use coins for day passes. You can cash out the coins you win.</p>
        <motion.div key={checkout ? "payment" : "amount"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="mt-5">
          {!stripePromise ? (
            <div role="status" className="flex items-center gap-3 rounded-2xl bg-play-gold p-4 text-sm">
              <AlertCircle className="size-5 shrink-0" /> Top-ups are unavailable right now.
            </div>
          ) : !checkout ? (
            <form onSubmit={handleStartPayment} className="space-y-5">
              <fieldset disabled={createIntent.isPending} className="min-w-0 space-y-3">
                <Label htmlFor="amount" className="text-sm font-medium">Amount in naira</Label>
                <div className="relative group/input">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-semibold">
                    ₦
                  </div>
                  <Input
                    id="amount"
                    type="number"
                    inputMode="numeric"
                    min="100"
                    step="100"
                    required
                    value={amountNaira}
                    onChange={(e) => setAmountNaira(e.target.value)}
                    className={`${mobileField} pl-10 text-xl font-bold`}
                  />
                </div>
                <TopUpChoices amount={amountNaira} onChange={setAmountNaira} />
              </fieldset>
              <MobileButton
                type="submit"
                disabled={createIntent.isPending}
              >
                Continue to payment
                {createIntent.isPending ? <Loader2 className="motion-safe:animate-spin" /> : <ArrowRight />}
              </MobileButton>
            </form>
          ) : (
            <Elements 
              stripe={stripePromise} 
              options={{ 
                clientSecret: checkout.clientSecret,
                appearance: { 
                  theme: 'stripe', 
                  // Stripe's iframe cannot inherit the Play link and ink tokens.
                  variables: { colorPrimary: '#006454', colorText: '#1f2937', borderRadius: '16px' }
                } 
              }}
            >
              <StripeCheckoutForm
                onSuccess={handleSuccess}
                onCancel={() => setCheckout(null)}
              />
            </Elements>
          )}
        </motion.div>
      </section>
    </div>
  );
}

export default function WalletPage() {
  return (
    <RequireAuth>
      <Suspense>
        <WalletScreen />
      </Suspense>
    </RequireAuth>
  );
}
