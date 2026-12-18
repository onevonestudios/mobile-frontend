import { describe, expect, it } from "bun:test";
import { ignGuideReducer } from "./ignGuide";

describe("IGN guide", () => {
  it("opens on first focus and stays open for the click from the same tap", () => {
    const focused = ignGuideReducer("unseen", "activate");
    expect(focused).toBe("open");
    expect(ignGuideReducer(focused, "activate")).toBe("open");
  });

  it("does not reopen when focus returns or the player moves the cursor", () => {
    const closed = ignGuideReducer("open", "dismiss");
    expect(closed).toBe("dismissed");
    expect(ignGuideReducer(closed, "activate")).toBe("dismissed");
  });

  it("lets the player request help before or after automatic guidance", () => {
    expect(ignGuideReducer("unseen", "help")).toBe("open");
    expect(ignGuideReducer("dismissed", "help")).toBe("open");
  });
});
