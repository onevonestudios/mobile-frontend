"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { authApi } from "@/lib/api/endpoints";

export function TwitchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
    </svg>
  );
}

export function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

/** Starts Twitch/YouTube account linking and returns here (`returnPath`) when done. */
export function StreamLinkButtons({ returnPath }: { returnPath: string }) {
  const [pending, setPending] = useState<"twitch" | "youtube" | null>(null);

  const link = async (provider: "twitch" | "youtube") => {
    setPending(provider);
    try {
      const { authorizationUrl } = await authApi.streamLinkUrl(provider, `${window.location.origin}${returnPath}`);
      window.location.assign(authorizationUrl);
    } catch (err) {
      toast.error((err as Error).message);
      setPending(null);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <Button
        type="button"
        variant="outline"
        aria-label="Link Twitch"
        className="h-12 rounded-full border-transparent bg-play-blue px-2 text-sm font-semibold text-play-ink hover:bg-accent-purple/20 motion-safe:active:scale-[0.97]"
        onClick={() => link("twitch")}
        disabled={pending !== null}
      >
        {pending === "twitch" ? (
          <Loader2 className="motion-safe:animate-spin" />
        ) : (
          <TwitchIcon className="size-4 text-[#7735de]" />
        )}
        Twitch
      </Button>
      <Button
        type="button"
        variant="outline"
        aria-label="Link YouTube"
        className="h-12 rounded-full border-transparent bg-play-peach px-2 text-sm font-semibold text-play-ink hover:bg-accent-coral/30 motion-safe:active:scale-[0.97]"
        onClick={() => link("youtube")}
        disabled={pending !== null}
      >
        {pending === "youtube" ? (
          <Loader2 className="motion-safe:animate-spin" />
        ) : (
          <YoutubeIcon className="size-4 text-[#e21c1c]" />
        )}
        YouTube
      </Button>
    </div>
  );
}
