"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import type { MatchRoom } from "@/lib/api/types";
import { getAccessToken } from "@/lib/auth/tokenMemory";
import { canCancelUnstarted, type RoomPhase } from "@/lib/play/playSteps";

type Observation = "opened" | "foreground_return" | "manual_action" | "disconnect_seen" | "closed";

export function deviceFamily(agent: string, touchPoints: number) {
  if (/android/i.test(agent)) return "android";
  if (/iphone|ipad|ipod/i.test(agent) || (/macintosh/i.test(agent) && touchPoints > 1)) return "ios";
  return "other";
}

async function send(matchId: string, event: Observation) {
  const token = getAccessToken();
  if (!token) return;
  // Do not refresh credentials, send the room URL as referrer or block gameplay.
  await fetch("/api/v1/matchday-metrics", {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ matchId, event, device: deviceFamily(navigator.userAgent, navigator.maxTouchPoints) }),
  }).catch(() => undefined);
}

export function createRoomObserver(emit: (event: Observation) => void) {
  const seen = new Set<Observation>();
  let hidden = false;
  return {
    once(event: "opened" | "disconnect_seen" | "closed") {
      if (seen.has(event)) return;
      seen.add(event);
      emit(event);
    },
    visibility(state: DocumentVisibilityState) {
      if (hidden && state === "visible") emit("foreground_return");
      hidden = state === "hidden";
    },
    action() {
      emit("manual_action");
    },
  };
}

export function useMatchdayMetrics(room: MatchRoom | undefined, phase: RoomPhase | null) {
  const matchId = room?.match.id;
  const preparing = !!phase && canCancelUnstarted(phase);
  const disconnected = !!room?.disconnectReportedAt;
  const closed = !!room?.matchEndedAt || phase === "finished" || phase === "cancelled" || phase === "expired";
  const current = useRef<{ id: string; observer: ReturnType<typeof createRoomObserver> } | null>(null);

  useEffect(() => {
    if (!matchId) return;
    if (current.current?.id !== matchId) {
      current.current = { id: matchId, observer: createRoomObserver((event) => void send(matchId, event)) };
    }
    const { observer } = current.current;
    observer.once("opened");
    if (disconnected) observer.once("disconnect_seen");
    if (closed) observer.once("closed");
    if (!preparing) return;
    const visibility = () => observer.visibility(document.visibilityState);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [matchId, preparing, disconnected, closed]);

  return (event: MouseEvent<HTMLElement>) => {
    if (!preparing || !matchId || current.current?.id !== matchId || !(event.target instanceof Element)) return;
    const control = event.target.closest("button:enabled, a[href], [role=button]:not([aria-disabled=true])");
    if (control) current.current.observer.action();
  };
}
