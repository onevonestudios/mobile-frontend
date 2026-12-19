import { afterEach, describe, expect, it, mock } from "bun:test";
import { ApiError, api, apiForm, errorMessageFrom, unwrap } from "./client";
import { authApi, fcMobileApi, matchRoomApi } from "./endpoints";
import { setAccessToken } from "@/lib/auth/tokenMemory";

const realFetch = globalThis.fetch;

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
  globalThis.fetch = realFetch;
  setAccessToken(null);
});

describe("errorMessageFrom / unwrap", () => {
  it("reads string and array messages, falling back when absent", () => {
    expect(errorMessageFrom({ message: "Buy today’s pass to play" }, "x")).toBe("Buy today’s pass to play");
    expect(errorMessageFrom({ message: ["a", "b"] }, "x")).toBe("a; b");
    expect(errorMessageFrom(null, "fallback")).toBe("fallback");
    expect(errorMessageFrom({ message: "  " }, "fallback")).toBe("fallback");
  });

  it("unwraps the `{ status, message, data }` envelope", () => {
    expect(unwrap<number>({ status: true, message: "ok", data: 5 })).toBe(5);
    expect(unwrap<string>("raw")).toBe("raw");
  });
});

describe("api", () => {
  it("sends the bearer token and returns the data", async () => {
    setAccessToken("token-1");
    const fetchMock = mock(async (_url: string, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer token-1");
      return jsonResponse(200, { status: true, data: { ok: true } });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await expect(api<{ ok: boolean }>("/fc-mobile/me")).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/fc-mobile/me");
  });

  it("refreshes once on 401 and retries with the new token", async () => {
    setAccessToken("expired");
    const seen: string[] = [];
    globalThis.fetch = mock(async (url: string, init?: RequestInit) => {
      if (url === "/api/v1/auth/refresh") {
        return jsonResponse(200, { status: true, data: { accessToken: "fresh" } });
      }
      const auth = (init?.headers as Record<string, string>).Authorization;
      seen.push(auth);
      return auth === "Bearer fresh" ? jsonResponse(200, { status: true, data: 1 }) : jsonResponse(401, { message: "Unauthorized" });
    }) as unknown as typeof fetch;
    await expect(api<number>("/fc-mobile/me")).resolves.toBe(1);
    expect(seen).toEqual(["Bearer expired", "Bearer fresh"]);
  });

  it("throws an ApiError with the backend message and status", async () => {
    globalThis.fetch = mock(async () => jsonResponse(403, { message: "Buy today’s pass to play" })) as unknown as typeof fetch;
    const err = (await api("/fc-mobile/queue", { method: "POST" }).catch((e: unknown) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(403);
    expect(err.message).toBe("Buy today’s pass to play");
  });

  it("does not try to refresh public calls", async () => {
    const fetchMock = mock(async () => jsonResponse(401, { message: "nope" }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await expect(api("/fc-mobile/leaderboard", { auth: false })).rejects.toThrow("nope");
    expect(fetchMock.mock.calls).toHaveLength(1);
  });
});

describe("mobile lobby API", () => {
  it("keeps queue entry independent and binds lobby actions, kits and kickoff to the revision", async () => {
    const requests: unknown[] = [];
    globalThis.fetch = mock(async (url: string, init?: RequestInit) => {
      requests.push([url, init?.method, init?.body && JSON.parse(String(init.body))]);
      return jsonResponse(200, { data: { revision: 3 } });
    }) as unknown as typeof fetch;

    await fcMobileApi.joinQueue();
    await fcMobileApi.retryRoom();
    const { revision } = await matchRoomApi.mobileLobby("ABC");
    const share = { action: "share", revision, code: "001", url: "https://s.fcm.ea.com/ABC" } as const;
    await matchRoomApi.updateMobileLobby("ABC", share);
    await matchRoomApi.setPresentation("ABC", { side: "HOME", mobileLobbyRevision: revision });
    await matchRoomApi.start("ABC", revision);
    expect(requests).toEqual([
      ["/api/v1/fc-mobile/queue", "POST", undefined],
      ["/api/v1/fc-mobile/queue/retry-room", "POST", undefined],
      ["/api/v1/match-rooms/ABC/mobile-lobby", "GET", undefined],
      ["/api/v1/match-rooms/ABC/mobile-lobby", "POST", share],
      ["/api/v1/match-rooms/ABC/stream-presentation", "PATCH", { side: "HOME", mobileLobbyRevision: 3 }],
      ["/api/v1/match-rooms/ABC/start", "POST", { mobileLobbyRevision: 3 }],
    ]);
  });
});

describe("FC Mobile welcome guide", () => {
  it("reads the account flag and dismisses the guide for the signed-in player", async () => {
    setAccessToken("token-1");
    globalThis.fetch = mock(async (url: string, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer token-1");
      if (url === "/api/v1/users/me") {
        return jsonResponse(200, { data: { id: "u1", fcMobileWelcomePending: true } });
      }
      expect(url).toBe("/api/v1/fc-mobile/me/welcome/dismiss");
      expect(init?.method).toBe("PUT");
      return jsonResponse(200, { data: null });
    }) as unknown as typeof fetch;

    expect((await authApi.me()).fcMobileWelcomePending).toBe(true);
    await expect(fcMobileApi.dismissWelcome()).resolves.toBeNull();
  });
});

describe("fcMobileApi.saveProfile", () => {
  it("omits the device for IGN-only saves and sends null only to clear it", async () => {
    const bodies: unknown[] = [];
    globalThis.fetch = mock(async (url: string, init?: RequestInit) => {
      expect(url).toBe("/api/v1/fc-mobile/me/profile");
      expect(init?.method).toBe("PUT");
      bodies.push(JSON.parse(String(init?.body)));
      return jsonResponse(200, { data: { inGameName: "Ace10", platform: null } });
    }) as unknown as typeof fetch;

    await fcMobileApi.saveProfile(undefined, "Ace10");
    await fcMobileApi.saveProfile(null, "Ace10");
    expect(bodies).toEqual([{ inGameName: "Ace10" }, { inGameName: "Ace10", platform: null }]);
  });
});

describe("apiForm", () => {
  it("sends FormData without setting Content-Type", async () => {
    setAccessToken("token-1");
    const form = new FormData();
    form.append("file", new Blob(["x"], { type: "image/png" }), "shot.png");
    const fetchMock = mock(async (_url: string, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer token-1");
      expect(headers["Content-Type"]).toBeUndefined();
      expect(init?.body).toBe(form);
      return jsonResponse(200, { status: true, data: { id: "m1" } });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await expect(apiForm<{ id: string }>("/match-rooms/ABC/chat/image", form)).resolves.toEqual({ id: "m1" });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/match-rooms/ABC/chat/image");
  });
});
