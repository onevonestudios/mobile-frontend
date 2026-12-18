"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fcMobileApi } from "@/lib/api/endpoints";
import type { FcMobileStatus } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getAccessToken } from "@/lib/auth/tokenMemory";
import { ONLINE_KEY, PRESENCE_POLL_MS, STATUS_KEY } from "@/lib/play/queryKeys";

function patchOnlineCount(queryClient: ReturnType<typeof useQueryClient>, playersOnline: number) {
  queryClient.setQueryData(ONLINE_KEY, { playersOnline });
  queryClient.setQueryData(STATUS_KEY, (prev: FcMobileStatus | undefined) =>
    prev ? { ...prev, playersOnline } : prev,
  );
}

function leavePresenceKeepalive() {
  const token = getAccessToken();
  if (!token) return;
  void fetch("/api/v1/fc-mobile/presence/leave", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: "{}",
    keepalive: true,
    credentials: "include",
  });
}

/** Heartbeats every 5s while signed in so Play’s online count drops when a tab closes. */
export function FcMobilePresence() {
  const { user, ready } = useAuth();
  const queryClient = useQueryClient();
  const enabled = ready && !!user;

  useQuery({
    queryKey: ONLINE_KEY,
    queryFn: async () => {
      const result = await fcMobileApi.heartbeat();
      patchOnlineCount(queryClient, result.playersOnline);
      return result;
    },
    enabled,
    refetchInterval: PRESENCE_POLL_MS,
    refetchIntervalInBackground: true,
    staleTime: 0,
  });

  useEffect(() => {
    if (!enabled) return;
    const onPageHide = () => leavePresenceKeepalive();
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [enabled]);

  return null;
}
