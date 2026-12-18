import { describe, expect, it } from "bun:test";
import postcss from "postcss";
import config from "@/tailwind.config";

const { play, primary, ring } = config.theme.extend.colors;
const css = await Bun.file(new URL("../../app/globals.css", import.meta.url)).text();
const tokens = new Map<string, string>();
postcss.parse(css).walkRules(":root", rule => {
  rule.walkDecls(decl => { tokens.set(decl.prop, decl.value); });
});

// Resolve only root tokens: a page marker cannot style every route and Radix portal.
function color(value: string) {
  const resolved = value.replace(/var\((--[\w-]+)\)/g, (_, name) => tokens.get(name) ?? "");
  const hex = Bun.color(resolved, "hex");
  if (!hex) throw new Error(`Invalid mobile color: ${value}`);
  return hex;
}

function luminance(value: string) {
  const [r, g, b] = Bun.color(color(value), "[rgb]")!.map(channel => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("Mobile oneVone palette", () => {
  it("provides the approved card colors without a dashboard preview", () => {
    expect([play.mint, play.blue, play.peach, play.lilac].map(color))
      .toEqual(["#9eeede", "#e8d3fd", "#ffcec5", "#d9f8f2"]);
    expect(color(play.canvas)).toBe("#f8fafc");
    expect(color(play.active)).toBe("#1f2937");
    expect(color(play.outline)).toBe(color(primary.DEFAULT));
  });

  it("keeps slate labels on teal actions and white labels on destructive actions", () => {
    expect(color(primary.DEFAULT)).toBe("#00d1a7");
    expect(color(primary.foreground)).toBe(play.ink);
    for (const fill of [primary.DEFAULT, play.hover]) {
      expect(contrast(primary.foreground, fill)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast("white", play.danger)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps text and keyboard focus legible on every card and dialog tone", () => {
    for (const fill of [play.mint, play.blue, play.peach, play.lilac, play.field, play.canvas, "white"]) {
      expect(contrast(play.ink, fill)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(play.muted, fill)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ring, fill)).toBeGreaterThanOrEqual(3);
    }
  });
});
