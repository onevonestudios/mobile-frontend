"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";

/** Reads `?linked=success&provider=…` or `?error=…` left by the OAuth callback, then cleans the URL. */
export function OAuthReturnToast() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  useEffect(() => {
    const linked = params.get("linked");
    const error = params.get("error");
    if (!linked && !error) return;
    if (linked === "success") {
      const provider = params.get("provider");
      toast.success(`${provider === "youtube" ? "YouTube" : "Twitch"} linked`);
      void queryClient.invalidateQueries({ queryKey: ["fc-mobile", "status"] });
    } else if (error) {
      toast.error(error);
    }
    router.replace(pathname);
  }, [params, router, pathname, queryClient]);

  return null;
}
