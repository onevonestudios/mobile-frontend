import { afterEach, expect, it, mock } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { PracticeEntry } from "@/components/practice/PracticeEntry";
import { Challenge, PracticeRoom } from "@/components/practice/PracticeRoom";
import { pilotQuery, practiceReport, recordingError, updatePilot, uploadVideo, type Pilot } from "./pilot";

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });
const session: Pilot = {
  eligible: true, state: "PAIRED", sessionId: "room", consented: true, opponentConsented: true,
  recorder: "me", challenge: "PRIVATE", invite: "00ABC",
};

function room(overrides: Partial<Pilot>) {
  return renderToStaticMarkup(<PracticeRoom session={{ ...session, ...overrides }} pending={false}
    refresh={() => {}} send={() => {}} showChallenge={() => {}} />);
}

it("hides the entry until eligibility is confirmed", () => {
  for (const eligible of [undefined, false, true]) {
    const client = new QueryClient();
    if (eligible !== undefined) client.setQueryData(pilotQuery.queryKey, { eligible, state: "IDLE" });
    const html = renderToStaticMarkup(<QueryClientProvider client={client}><PracticeEntry /></QueryClientProvider>);
    expect(html.includes('href="/practice/recording"')).toBe(eligible === true);
    client.clear();
  }
});

it("never shares invites or recording controls before both players consent", () => {
  expect(room({ consented: false })).toContain("I agree to private recording");
  expect(room({ consented: false })).toContain("local AI");
  expect(room({ consented: false })).toContain("seven days after submission");
  expect(room({ opponentConsented: false })).toContain("Waiting for your opponent");
  expect(room({ opponentConsented: false, recorder: "opponent" })).not.toContain("00ABC");
  expect(room({ recorder: null })).toContain("I’ll host and record");
  expect(room({ invite: null })).toContain("Share private invite");
  expect(room({ state: "READY", ready: true })).not.toContain("Ready to play");
});

it("keeps the original link and provides a selectable Match ID for guests", () => {
  const invite = "https://s.fcm.ea.com/game?token=abc%2B";
  expect(room({ recorder: "opponent", invite })).toContain(`href="${invite}"`);
  expect(room({ recorder: "opponent" })).toContain("00ABC");
  expect(room({ recorder: "opponent", invite: "javascript:alert(1)" })).not.toContain("href=");
});

it("isolates the recording challenge and local preview by role and stage", () => {
  expect(room({ state: "READY" })).not.toContain("Show challenge");
  expect(room({ state: "PLAYING" })).toContain("Show challenge only");
  expect(room({ state: "PLAYING", recorder: "opponent" })).not.toContain("Show challenge");
  expect(room({ state: "PLAYING", opponentConsented: false })).not.toContain("Show challenge");
  const challenge = renderToStaticMarkup(<Challenge code="PRIVATE" close={() => {}} />);
  expect(challenge).toContain("PRIVATE");
  expect(challenge).not.toContain("00ABC");
  expect(room({ state: "ENDED", reported: true, opponentConsented: false })).not.toContain('type="file"');
});

it("lets either player seal once after play, including after upload", () => {
  expect(room({ state: "PLAYING" })).not.toContain("Seal practice score");
  for (const state of ["ENDED", "SUBMITTED"] as const) {
    for (const recorder of ["me", "opponent"] as const) {
      const open = room({ state, recorder, reported: false });
      expect(open).toContain("Your goals");
      expect(open).toContain("Opponent’s goals");
      expect(open).toContain("Seal practice score");
      expect(open).not.toContain('type="file"');
      const sealed = room({ state, recorder, reported: true });
      expect(sealed).toContain("Your practice score is sealed");
      expect(sealed).not.toContain("Seal practice score");
      expect(sealed.includes('type="file"')).toBe(state === "ENDED" && recorder === "me");
      if (state === "ENDED" && recorder === "opponent") expect(sealed).toContain("Back to Play");
    }
  }
});

it("accepts draws and rejects missing, fractional or out-of-range goals", () => {
  expect(practiceReport("0", "0")).toEqual({ action: "report", goalsFor: 0, goalsAgainst: 0 });
  for (const invalid of ["", " ", "-1", "1.5", "1e1", "100"]) {
    expect(practiceReport(invalid, "0")).toBeUndefined();
    expect(practiceReport("0", invalid)).toBeUndefined();
  }
});

it("posts the score from the reporting player’s perspective", async () => {
  const report = practiceReport("99", "0");
  if (!report) throw new Error("Expected a valid score");
  globalThis.fetch = mock(async (url: string, init: RequestInit) => {
    expect(url).toBe("/api/v1/fc-mobile/practice");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ action: "report", goalsFor: 99, goalsAgainst: 0, sessionId: "room" });
    return Response.json({ data: { ...session, state: "SUBMITTED", reported: true } });
  }) as unknown as typeof fetch;
  expect((await updatePilot(report, "room"))?.reported).toBe(true);
});

it("posts only practice commands and unwraps the response", async () => {
  globalThis.fetch = mock(async (url: string, init: RequestInit) => {
    expect(url).toBe("/api/v1/fc-mobile/practice");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ action: "invite", invite: "00ABC", sessionId: "room" });
    return Response.json({ data: session });
  }) as unknown as typeof fetch;
  expect(await updatePilot({ action: "invite", invite: "00ABC" }, "room")).toEqual(session);
});

const chunk = 4 * 1024 * 1024;
const file = new File([new Uint8Array(chunk + 5)], "personal-name.mp4", { type: "video/mp4" });
const upload = () => uploadVideo("room", file, new AbortController().signal, () => {});

it("resumes an interrupted upload from the server offset with the same fingerprint", async () => {
  let offset = 0;
  let interrupt = true;
  const ids = new Set<string>();
  const offsets: number[] = [];
  globalThis.fetch = mock(async (url: string, init: RequestInit) => {
    if (init.method === "GET") return Response.json({ data: { ...session, state: "ENDED", reported: true, uploadedBytes: offset } });
    expect(url).toBe("/api/v1/fc-mobile/practice/room/chunks");
    const form = init.body as FormData;
    const id = String(form.get("uploadId"));
    expect(id).toMatch(/^[0-9a-f]{64}$/);
    ids.add(id);
    offsets.push(Number(form.get("offset")));
    expect(form.get("total")).toBe(String(file.size));
    const part = form.get("file") as File;
    expect(part.size).toBeLessThanOrEqual(chunk);
    expect(part.name).not.toBe(file.name);
    if (offset && interrupt) {
      interrupt = false;
      return Response.json({}, { status: 503 });
    }
    offset += part.size;
    return Response.json({ data: { uploadedBytes: offset, complete: offset === file.size } });
  }) as unknown as typeof fetch;
  await expect(upload()).rejects.toThrow();
  await upload();
  expect(offsets).toEqual([0, chunk, chunk]);
  expect(ids.size).toBe(1);
});

it("rejects unsuitable files, revoked consent and unconfirmed progress", async () => {
  expect(recordingError(new File([], "empty.mp4", { type: "video/mp4" }))).toBeTruthy();
  expect(recordingError(new File(["text"], "private.txt"))).toBeTruthy();
  expect(recordingError({ size: 513 * 1024 * 1024, type: "video/mp4" } as File)).toBeTruthy();
  let consent = false;
  let reported = false;
  globalThis.fetch = mock(async (_url: string, init: RequestInit) => Response.json({
    data: init.method === "GET" ? { ...session, state: "ENDED", reported, opponentConsented: consent }
      : { uploadedBytes: 0, complete: false },
  })) as unknown as typeof fetch;
  await expect(upload()).rejects.toThrow("permission");
  consent = true;
  await expect(upload()).rejects.toThrow("permission");
  reported = true;
  await expect(upload()).rejects.toThrow("progress");
  consent = false;
  await expect(upload()).rejects.toThrow("permission");
});
