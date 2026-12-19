import { describe, expect, it } from "vite-plus/test";

import {
  isBlockedUpstreamGitHubFeed,
  isBlockedUpstreamUpdateTarget,
  normalizeForkUpdateFeedUrl,
  resolveForkNpmPackageName,
} from "./forkUpdateGuard.ts";

describe("forkUpdateGuard", () => {
  it("blocks upstream T3 repositories, domains, and npm package URLs", () => {
    expect(isBlockedUpstreamUpdateTarget("https://github.com/pingdotgg/t3code/releases")).toBe(
      true,
    );
    expect(isBlockedUpstreamUpdateTarget("https://api.github.com/repos/pingdotgg/t3code")).toBe(
      true,
    );
    expect(isBlockedUpstreamUpdateTarget("https://t3.codes/download")).toBe(true);
    expect(isBlockedUpstreamUpdateTarget("https://registry.npmjs.org/t3/latest")).toBe(true);
    expect(isBlockedUpstreamUpdateTarget("pingdotgg/t3code")).toBe(true);

    expect(isBlockedUpstreamUpdateTarget("https://updates.coracodes.internal/stable")).toBe(false);
    expect(isBlockedUpstreamUpdateTarget("https://github.com/fernandopecosta/cora-codes")).toBe(
      false,
    );
  });

  it("blocks upstream GitHub feed metadata while allowing the company fork", () => {
    expect(
      isBlockedUpstreamGitHubFeed({ provider: "github", owner: "pingdotgg", repo: "t3code" }),
    ).toBe(true);
    expect(
      isBlockedUpstreamGitHubFeed({
        provider: "generic",
        url: "https://t3.codes/updates/latest-mac.yml",
      }),
    ).toBe(true);
    expect(
      isBlockedUpstreamGitHubFeed({
        provider: "github",
        owner: "fernandopecosta",
        repo: "cora-codes",
      }),
    ).toBe(false);
  });

  it("only accepts non-upstream https feed URLs", () => {
    expect(normalizeForkUpdateFeedUrl(undefined)).toBeUndefined();
    expect(normalizeForkUpdateFeedUrl("http://updates.internal/feed")).toBeUndefined();
    expect(normalizeForkUpdateFeedUrl("https://t3.codes/feed")).toBeUndefined();
    expect(normalizeForkUpdateFeedUrl("https://github.com/pingdotgg/t3code")).toBeUndefined();
    expect(normalizeForkUpdateFeedUrl("https://updates.company.internal/cora/")).toBe(
      "https://updates.company.internal/cora/",
    );
  });

  it("refuses the upstream public t3 npm package while allowing a scoped company package", () => {
    expect(resolveForkNpmPackageName(undefined)).toBeUndefined();
    expect(resolveForkNpmPackageName("t3")).toBeUndefined();
    expect(resolveForkNpmPackageName(" T3 ")).toBeUndefined();
    expect(resolveForkNpmPackageName("@cora/cli")).toBe("@cora/cli");
  });
});
