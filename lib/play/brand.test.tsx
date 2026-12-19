import { expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Logo } from "@/components/brand/Logo";
import manifest from "@/app/manifest";

it("keeps the FC Mobile label with the Co-op Split wordmark", () => {
  const html = renderToStaticMarkup(<Logo />);
  expect(html).toContain("FC Mobile");
  expect(html).toContain('src="/onevone-studios-logo.svg"');
  expect(readFileSync("public/onevone-studios-logo.svg", "utf8")).toContain("Co-op Split");
});

it("uses square controller artwork for installs and browser icons", () => {
  expect(readFileSync("public/onevone-icon.svg", "utf8")).toContain("Co-op Split");
  expect(readFileSync("app/favicon.ico").readUInt16LE(4)).toBe(6);
  const images = manifest().icons!.filter(icon => icon.type === "image/png");
  expect(images).toHaveLength(2);
  for (const { src, sizes } of [...images, { src: "/apple-icon.png", sizes: "180x180" }]) {
    const png = readFileSync(`${src === "/apple-icon.png" ? "app" : "public"}${src}`);
    expect(sizes).toBe(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`);
  }
});
