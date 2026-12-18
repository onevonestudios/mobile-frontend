import { setAccessToken } from "@/lib/auth/tokenMemory";

let inFlight: Promise<boolean> | null = null;

/**
 * Single-flight refresh. The backend rotates refresh tokens with reuse detection, so two
 * concurrent refreshes with the same cookie would revoke the session.
 */
export function refreshAccessToken(): Promise<boolean> {
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      const res = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!res.ok) return false;
      const json = (await res.json()) as { status?: boolean; data?: { accessToken?: string } };
      if (json?.status && json.data?.accessToken) {
        setAccessToken(json.data.accessToken);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}
