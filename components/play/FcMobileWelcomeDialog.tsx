"use client";

import type { ComponentType, SVGProps } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarDays, Sun } from "lucide-react";
import { AppleIcon, GooglePlayIcon } from "@/components/icons/StoreIcons";
import { spring } from "@/components/play/PlayMotion";
import { MobileButton } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { MobileDialogContent } from "@/components/ui/mobile-dialog";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi } from "@/lib/api/endpoints";
import type { FcMobilePricing } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { welcomePrizeFacts } from "@/lib/play/prizeCopy";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const DOWNLOADS: { platform: string; caption: string; store: string; href: string; Icon: IconType }[] = [
  {
    platform: "iOS",
    caption: "Download on the",
    store: "App Store",
    href: "https://apps.apple.com/ng/app/ea-sports-fc-mobile-soccer/id1094930513",
    Icon: AppleIcon,
  },
  {
    platform: "Android",
    caption: "Get it on",
    store: "Google Play",
    href: "https://play.google.com/store/apps/details?id=com.ea.gp.fifamobile",
    Icon: GooglePlayIcon,
  },
];

export function WelcomeGuide({ pricing }: { pricing?: FcMobilePricing }) {
  const facts = welcomePrizeFacts(pricing);
  const reduced = useReducedMotion();
  return (
    <div className="space-y-3 text-play-ink">
      <div className="grid grid-cols-3 gap-1.5">
        {facts.stats.map(({ value, label }, i) => (
          <motion.div
            key={label}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring, delay: i * 0.05 }}
            className={`min-w-0 rounded-2xl px-1 py-3 text-center [overflow-wrap:anywhere] ${["bg-play-blue", "bg-play-lilac", "bg-play-peach"][i]}`}
          >
            <p className="text-[clamp(0.94rem,4.6vw,1.25rem)] font-bold tracking-tight">{value}</p>
            <p className="mt-1 text-[10px] font-semibold leading-tight">{label}</p>
          </motion.div>
        ))}
      </div>
      <section className="rounded-2xl bg-play-field p-4 text-[13px] leading-relaxed">
        <h3 className="mb-1 flex items-center gap-2 text-sm font-bold">
          <Sun className="size-4" /> Win daily
        </h3>
        <p>Get today’s pass and tap <strong>Find Match</strong>. Play as often as you like until midnight. {facts.dailyWinners}</p>
        <p className="mt-2">After pairing, join the same Head to Head lobby. One player must go live on Twitch or YouTube before kickoff. The match is recorded for AI score verification.</p>
        <h3 className="mb-1 mt-3 flex items-center gap-2 border-t border-black/10 pt-3 text-sm font-bold">
          <CalendarDays className="size-4" /> Win the month
        </h3>
        <p>Each win earns 3 points and each draw earns 1. {facts.monthlyQualify}</p>
      </section>
    </div>
  );
}

export function FcMobileWelcomeDialog() {
  const { user, ready } = useAuth();
  const dismiss = useMutation({
    mutationFn: fcMobileApi.dismissWelcome,
    retry: 1,
    onError: () => toast.error("Couldn’t save your preference. You may see this guide again next time."),
  });

  const pending = ready && !!user?.fcMobileWelcomePending;
  const pricing = useQuery({ queryKey: ["fc-mobile", "pricing"], queryFn: fcMobileApi.pricing, enabled: pending });

  if (!pending || !user) return null;

  return (
    <Dialog key={user.id} defaultOpen onOpenChange={(open) => { if (!open) dismiss.mutate(); }}>
      <MobileDialogContent
        art="cup" tone="mint"
        title={<>Play EA FC Mobile.<br />Win ₦50K Every Day!</>}
        description="Play ranked 1v1s for a share of the daily prize pool. Your points also count toward the monthly grand prize."
        actions={
          <DialogClose asChild>
            <MobileButton type="button">Get started <ArrowRight /></MobileButton>
          </DialogClose>
        }
      >
        <WelcomeGuide pricing={pricing.data} />
        <div className="mt-4 text-center">
          <h3 className="text-sm font-bold tracking-tight">Get EA SPORTS FC Mobile</h3>
          <p className="mt-1 text-xs text-play-muted">You’ll need the game to play.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DOWNLOADS.map(({ platform, caption, store, href, Icon }) => (
              <a
                key={platform} href={href} target="_blank" rel="noopener noreferrer"
                aria-label={`Download FC Mobile for ${platform} on the ${store}`}
                className="flex min-h-14 items-center justify-center gap-1.5 rounded-2xl bg-play-field px-1 hover:bg-play-blue focus-visible:outline-ring"
              >
                <Icon className="size-6 shrink-0" />
                <span className="flex flex-col items-start leading-tight">
                  <span className="text-[10px] font-medium">{caption}</span>
                  <span className="text-xs font-bold sm:text-sm">{store}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </MobileDialogContent>
    </Dialog>
  );
}
