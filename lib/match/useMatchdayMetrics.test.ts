import { expect, test } from "bun:test";
import { createRoomObserver, deviceFamily } from "./useMatchdayMetrics";

test("only hidden-to-visible transitions count; repeated polls and opens do not", () => {
  const events: string[] = [];
  const observer = createRoomObserver((event) => events.push(event));
  for (let i = 0; i < 2; i++) {
    observer.once("opened");
    observer.visibility("visible");
    observer.visibility("hidden");
    observer.visibility("hidden");
    observer.visibility("visible");
    observer.action();
  }
  observer.once("disconnect_seen");
  observer.once("disconnect_seen");
  observer.once("closed");
  observer.once("closed");
  expect(events).toEqual([
    "opened", "foreground_return", "manual_action", "foreground_return", "manual_action", "disconnect_seen", "closed",
  ]);
});

test("different rooms share neither seen events nor background state", () => {
  const events: string[] = [];
  createRoomObserver(() => {}).visibility("hidden");
  const next = createRoomObserver((event) => events.push(event));
  next.visibility("visible");
  next.once("opened");
  expect(events).toEqual(["opened"]);
});

test("only coarse device families, including desktop-mode iPad", () => {
  expect(deviceFamily("Android 15", 5)).toBe("android");
  expect(deviceFamily("iPhone", 5)).toBe("ios");
  expect(deviceFamily("Macintosh", 5)).toBe("ios");
  expect(deviceFamily("Macintosh", 0)).toBe("other");
  expect(deviceFamily("", 0)).toBe("other");
});
