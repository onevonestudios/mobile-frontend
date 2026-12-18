"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, CreditCard, Loader2, Smartphone } from "lucide-react";
import { MobileButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { MobileDialogContent } from "@/components/ui/mobile-dialog";
import { PhoneField } from "@/components/play/PhoneOnboardingDialog";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi } from "@/lib/api/endpoints";
import type { FcMobileStatus } from "@/lib/api/types";
import { formatCoins, formatLocalNgPhone } from "@/lib/format";
import { canAfford } from "@/lib/play/playSteps";
import { STATUS_KEY } from "@/lib/play/queryKeys";

type Step = "offer" | "airtime-phone" | "airtime-sms";

export function PassSummary({ price, balance }: { price: number; balance: number }) {
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-2 text-xs font-medium">
        <div className="rounded-2xl bg-play-lilac p-3">
          <dt>Pass price</dt>
          <dd className="mt-1 text-base font-bold tracking-tight [overflow-wrap:anywhere]">{formatCoins(price)}</dd>
        </div>
        <div className="rounded-2xl bg-play-blue p-3">
          <dt>Your balance</dt>
          <dd className="mt-1 text-base font-bold tracking-tight [overflow-wrap:anywhere]">{formatCoins(balance)}</dd>
        </div>
      </dl>
      {!canAfford(balance, price) && (
        <p role="status" className="flex items-start gap-2 rounded-2xl bg-play-peach p-3 text-[13px] leading-relaxed">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          You need {formatCoins(price - balance)} more. Top up your wallet or pay with airtime.
        </p>
      )}
    </div>
  );
}

type VasStart = {
  phone: string;
  phoneLocal: string;
  keyword: string;
  shortCode: string;
  instruction: string;
  alreadyOwned: boolean;
};

export function DayPassSubscribeDialog({
  open,
  onOpenChange,
  status,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: FcMobileStatus;
}) {
  const queryClient = useQueryClient();
  const affordable = canAfford(status.balanceCoins, status.prices.dayPassCoins);
  const [step, setStep] = useState<Step>("offer");
  const [phone, setPhone] = useState(() => formatLocalNgPhone(status.phone));
  const [instruction, setInstruction] = useState("SMS 1v1 to 2034");

  const setOpen = (next: boolean) => {
    if (next) {
      setStep("offer");
      setPhone(formatLocalNgPhone(status.phone));
    }
    onOpenChange(next);
  };

  const buyPass = useMutation({
    mutationFn: fcMobileApi.buyDayPass,
    onSuccess: () => {
      toast.success("Today’s pass is ready");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const startVas = useMutation({
    mutationFn: () => fcMobileApi.startDayPassVas(phone.trim()),
    onSuccess: (data: VasStart) => {
      if (data.alreadyOwned) {
        toast.success("Today’s pass is already active");
        setOpen(false);
        void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
        return;
      }
      setInstruction(data.instruction);
      setPhone(data.phoneLocal);
      setStep("airtime-sms");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const completeVas = useMutation({
    mutationFn: fcMobileApi.completeDayPassVas,
    onSuccess: () => {
      toast.success("Airtime confirmed. Today’s pass is ready");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const busy = buyPass.isPending || startVas.isPending || completeVas.isPending;
  const price = status.prices.dayPassCoins;
  const header = {
    offer: {
      art: "ticket", tone: "mint", title: "Today’s match pass",
      description: "Play unlimited matches until midnight in Lagos.",
    },
    "airtime-phone": {
      art: "phone", tone: "blue", title: "Pay with airtime",
      description: "Confirm the number you’ll text from. The pass will be charged to that number’s airtime.",
    },
    "airtime-sms": {
      art: "mail", tone: "lilac", title: "Send the SMS",
      description: `Send this message from ${phone || "your registered number"}, then confirm below.`,
    },
  } as const;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <MobileDialogContent
        {...header[step]}
        actions={step === "offer" ? (
          <>
            {affordable ? (
              <MobileButton type="button" onClick={() => buyPass.mutate()} disabled={busy} aria-busy={buyPass.isPending}>
                {buyPass.isPending ? <Loader2 className="motion-safe:animate-spin" /> : <CheckCircle2 />}
                Pay {formatCoins(price)}
              </MobileButton>
            ) : (
              <MobileButton asChild>
                <Link href="/wallet"><CreditCard /> Top up by bank transfer</Link>
              </MobileButton>
            )}
            <MobileButton type="button" tone="secondary" onClick={() => setStep("airtime-phone")} disabled={busy}>
              <Smartphone /> Pay with airtime
            </MobileButton>
          </>
        ) : step === "airtime-phone" ? (
          <>
            <MobileButton type="button" onClick={() => startVas.mutate()}
              aria-busy={startVas.isPending} disabled={busy || phone.trim().length < 10}>
              {startVas.isPending && <Loader2 className="motion-safe:animate-spin" />} Continue
            </MobileButton>
            <MobileButton type="button" tone="secondary" onClick={() => setStep("offer")} disabled={busy}>
              Back
            </MobileButton>
          </>
        ) : (
          <>
            <MobileButton type="button" onClick={() => completeVas.mutate()} disabled={busy} aria-busy={completeVas.isPending}>
              {completeVas.isPending ? <Loader2 className="motion-safe:animate-spin" /> : <CheckCircle2 />}
              I’ve sent the SMS
            </MobileButton>
            <MobileButton type="button" tone="secondary" onClick={() => setStep("airtime-phone")} disabled={busy}>
              Change number
            </MobileButton>
          </>
        )}
      >
        {step === "offer" && <PassSummary price={price} balance={status.balanceCoins} />}
        {step === "airtime-phone" && <PhoneField id="vas-phone" value={phone} onChange={setPhone} />}
        {step === "airtime-sms" && (
          <div role="status" className="rounded-2xl bg-play-field p-5 text-center">
            <p className="text-xs font-medium text-play-muted">SMS instructions</p>
            <p className="mt-2 text-2xl font-bold tracking-tight [overflow-wrap:anywhere]">{instruction}</p>
          </div>
        )}
      </MobileDialogContent>
    </Dialog>
  );
}
