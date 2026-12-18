import { describe, expect, it } from "bun:test";

const dockerfile = await Bun.file(new URL("../../Dockerfile", import.meta.url)).text();
const dockerignore = await Bun.file(new URL("../../.dockerignore", import.meta.url)).text();

describe("Mobile frontend Docker image", () => {
  it("matches the console standalone Bun image and listens on 3002", () => {
    expect(dockerfile).toContain("FROM oven/bun:1-alpine AS deps");
    expect(dockerfile).toContain("bun install --frozen-lockfile");
    expect(dockerfile).toContain("output for smaller image");
    expect(dockerfile).toContain("/app/.next/standalone");
    expect(dockerfile).toContain("EXPOSE 3002");
    expect(dockerfile).toContain('ENV PORT=3002');
    expect(dockerfile).toContain('CMD ["bun", "server.js"]');
  });

  it("bakes public API, Stripe and console URLs at build time", () => {
    for (const name of [
      "NEXT_PUBLIC_API_URL",
      "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
      "NEXT_PUBLIC_CONSOLE_URL",
    ]) {
      expect(dockerfile).toContain(`ARG ${name}`);
      expect(dockerfile).toContain(`ENV ${name}=\${${name}}`);
    }
  });

  it("keeps local installs and secrets out of the build context", () => {
    expect(dockerignore).toMatch(/^node_modules$/m);
    expect(dockerignore).toMatch(/^\.next$/m);
    expect(dockerignore).toMatch(/^\.env$/m);
    expect(dockerignore).toMatch(/^\.env\.\*$/m);
  });
});
