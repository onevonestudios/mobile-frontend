import { afterEach, describe, expect, it, mock } from "bun:test";
import { setAccessToken } from "@/lib/auth/tokenMemory";
import { authApi } from "@/lib/api/endpoints";

const realFetch = globalThis.fetch;

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
  globalThis.fetch = realFetch;
  setAccessToken(null);
});

describe("authApi.logout", () => {
  it("revokes the authenticated session then clears the refresh cookie", async () => {
    setAccessToken("access-1");
    const paths: string[] = [];
    globalThis.fetch = mock(async (url: string, init?: RequestInit) => {
      paths.push(String(url));
      if (url === "/api/v1/auth/logout") {
        expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer access-1");
      }
      return jsonResponse(200, { status: true, data: null });
    }) as unknown as typeof fetch;

    await authApi.logout();
    expect(paths).toEqual([
      "/api/v1/fc-mobile/presence/leave",
      "/api/v1/auth/logout",
      "/api/v1/auth/logout-session",
    ]);
  });

  it("still clears the refresh cookie when the access token is already gone", async () => {
    const paths: string[] = [];
    globalThis.fetch = mock(async (url: string) => {
      paths.push(String(url));
      return jsonResponse(200, { status: true, data: null });
    }) as unknown as typeof fetch;

    await authApi.logout();
    expect(paths).toEqual(["/api/v1/auth/logout-session"]);
  });
});
