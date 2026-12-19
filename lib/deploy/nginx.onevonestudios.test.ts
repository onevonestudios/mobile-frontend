import { describe, expect, it } from "bun:test";

const conf = await Bun.file(
  new URL("../../../nginx/conf.d/onevonestudios.conf", import.meta.url),
).text();
const compose = await Bun.file(
  new URL("../../../docker-compose-prod.yml", import.meta.url),
).text();
const mobileDockerfile = await Bun.file(
  new URL("../../Dockerfile", import.meta.url),
).text();
const frontendDockerfile = await Bun.file(
  new URL("../../../frontend/Dockerfile", import.meta.url),
).text();
const backendDockerfile = await Bun.file(
  new URL("../../../backend/Dockerfile", import.meta.url),
).text();

function httpsBlockFor(serverName: string): string {
  const blocks = conf.split(/(?=server \{)/);
  const match = blocks.find(
    (block) =>
      block.includes("listen 443") &&
      block.includes(`server_name ${serverName}`),
  );
  expect(match, `missing HTTPS server_name ${serverName}`).toBeTruthy();
  return match ?? "";
}

describe("onevonestudios nginx site", () => {
  it("proxies each hostname to the matching compose service and listen port", () => {
    expect(backendDockerfile).toContain("EXPOSE 3000");
    expect(frontendDockerfile).toContain("EXPOSE 3000");
    expect(mobileDockerfile).toContain("EXPOSE 3009");
    expect(compose).toContain("container_name: onevonestudios-mobile-frontend");
    expect(compose).toContain('expose:\n      - "3009"');

    const consoleHttps = httpsBlockFor(
      "onevonestudios.com www.onevonestudios.com",
    );
    expect(consoleHttps).toContain("proxy_pass http://onevonestudios-frontend:3000;");
    expect(consoleHttps).toContain("proxy_pass http://onevonestudios-backend:3000;");
    expect(consoleHttps).not.toContain("onevonestudios-mobile-frontend");

    const apiHttps = httpsBlockFor("api-everland1.onevonestudios.com");
    expect(apiHttps).toContain("proxy_pass http://onevonestudios-backend:3000;");
    expect(apiHttps).not.toContain("onevonestudios-frontend");
    expect(apiHttps).not.toContain("onevonestudios-mobile-frontend");

    const mobileHttps = httpsBlockFor(
      "mobile.onevonestudios.com www.mobile.onevonestudios.com",
    );
    expect(mobileHttps).toContain(
      "proxy_pass http://onevonestudios-mobile-frontend:3009;",
    );
    expect(mobileHttps).toContain("proxy_pass http://onevonestudios-backend:3000;");
    expect(mobileHttps).not.toContain(":3002");
  });

  it("does not send Docker nginx to the container loopback", () => {
    expect(conf).not.toContain("127.0.0.1");
    expect(conf).not.toContain("localhost");
  });
});
