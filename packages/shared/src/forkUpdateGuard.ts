export const FORK_REPOSITORY = "fernandopecosta/cora-codes";
export const FORK_REPOSITORY_OWNER = "fernandopecosta";
export const FORK_REPOSITORY_NAME = "cora-codes";

export const CORA_UPDATE_FEED_URL_ENV = "CORA_UPDATE_FEED_URL";
export const CORA_NPM_PACKAGE_NAME_ENV = "CORA_NPM_PACKAGE_NAME";

export const FORK_UPDATES_DISABLED_MESSAGE = "Updates are managed internally by Cora Codes.";

const BLOCKED_UPSTREAM_HOSTS = new Set(["t3.codes", "www.t3.codes"]);
const BLOCKED_UPSTREAM_REPO = "pingdotgg/t3code";

export function isBlockedUpstreamUpdateTarget(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed === "") return false;
  const lower = trimmed.toLowerCase();
  if (lower.includes(BLOCKED_UPSTREAM_REPO)) return true;
  if (lower.includes("registry.npmjs.org/t3/") || lower === "https://registry.npmjs.org/t3") {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (BLOCKED_UPSTREAM_HOSTS.has(host)) return true;
    if (
      (host === "github.com" ||
        host === "api.github.com" ||
        host === "raw.githubusercontent.com") &&
      parsed.pathname.toLowerCase().includes(BLOCKED_UPSTREAM_REPO)
    ) {
      return true;
    }
  } catch {
    // Non-URL repository slugs are checked by substring above.
  }
  return false;
}

export function isBlockedUpstreamGitHubFeed(feed: {
  readonly provider?: string | undefined;
  readonly owner?: string | undefined;
  readonly repo?: string | undefined;
  readonly url?: string | undefined;
}): boolean {
  if (feed.url !== undefined && isBlockedUpstreamUpdateTarget(feed.url)) return true;
  if (
    feed.owner?.trim().toLowerCase() === "pingdotgg" &&
    feed.repo?.trim().toLowerCase() === "t3code"
  ) {
    return true;
  }
  return false;
}

export function normalizeForkUpdateFeedUrl(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (isBlockedUpstreamUpdateTarget(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function resolveForkNpmPackageName(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  // Never query the upstream public `t3` package on npmjs.org.
  if (trimmed.toLowerCase() === "t3") return undefined;
  return trimmed;
}
