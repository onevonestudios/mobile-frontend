"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Smartphone } from "lucide-react";
import { MobileButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { MobileDialogContent } from "@/components/ui/mobile-dialog";
import { Input, mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi } from "@/lib/api/endpoints";
import { formatLocalNgPhone } from "@/lib/format";
import { STATUS_KEY } from "@/lib/play/queryKeys";

export function PhoneField({ id, value, onChange }: {
  id: string; value: string; onChange: (phone: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Phone number</Label>
      <div className="relative">
        <Smartphone aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-play-muted" />
        <Input
          id={id} type="tel" inputMode="tel" autoComplete="tel" required
          value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="0803 123 4567" className={`${mobileField} pl-11`}
        />
      </div>
    </div>
  );
}

export function PhoneOnboardingDialog({
  open,
  onOpenChange,
  currentPhone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPhone: string | null;
}) {
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState(() => formatLocalNgPhone(currentPhone));

  const setOpen = (next: boolean) => {
    if (next) setPhone(formatLocalNgPhone(currentPhone));
    onOpenChange(next);
  };

  const save = useMutation({
    mutationFn: () => fcMobileApi.savePhone(phone.trim()),
    onSuccess: async () => {
      toast.success("Phone number saved");
      await queryClient.invalidateQueries({ queryKey: STATUS_KEY });
      setOpen(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <MobileDialogContent
        art="phone" tone="blue" title="Add your number"
        description="Use a Nigerian number for your account, wallet and airtime payments."
        actions={
          <MobileButton
            type="button" aria-busy={save.isPending}
            disabled={save.isPending || phone.trim().length < 10}
            onClick={() => save.mutate()}
          >
            {save.isPending ? <><Loader2 className="motion-safe:animate-spin" /> Saving…</> : "Save number"}
          </MobileButton>
        }
      >
        <PhoneField id="onboard-phone" value={phone} onChange={setPhone} />
      </MobileDialogContent>
    </Dialog>
  );
}
