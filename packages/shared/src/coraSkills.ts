// oxlint-disable effecttsgo/node-builtin-import -- Synchronous skill directory probes shared by server and provider adapters.
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";

export const CORA_SKILLS_REPO_URL_ENV = "CORA_SKILLS_REPO_URL";
export const CORA_SKILLS_DIR_ENV = "CORA_SKILLS_DIR";
export const CORA_DEFAULT_HOME_DIR_NAME = ".cora-codes";

export type CoraSkillSource = "override" | "synced" | "bundled";

export interface CoraSkillEntry {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: string;
  readonly tags: ReadonlyArray<string>;
  readonly source: CoraSkillSource;
  readonly path: string;
}

export interface CoraMcpPreset {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: string;
  readonly transport: "http" | "stdio";
  readonly url?: string;
  readonly command?: string;
  readonly args?: ReadonlyArray<string>;
}

export interface CoraCatalogResponse {
  readonly skills: ReadonlyArray<CoraSkillEntry>;
  readonly mcpPresets: ReadonlyArray<CoraMcpPreset>;
  readonly syncConfigured: boolean;
  readonly lastSyncedAt: string | null;
  readonly lastSyncError: string | null;
}

export interface CoraSkillRoot {
  readonly directory: string;
  readonly source: CoraSkillSource;
}

const MAX_WALK_UP = 8;

function existingDirectory(candidate: string | undefined): string | undefined {
  if (!candidate) return undefined;
  try {
    return NodeFS.statSync(candidate).isDirectory() ? candidate : undefined;
  } catch {
    return undefined;
  }
}

export function resolveCoraBundledRoot(options?: {
  readonly resourcesPath?: string | undefined;
  readonly startDirs?: ReadonlyArray<string> | undefined;
}): string | undefined {
  const packagedResources =
    options?.resourcesPath ??
    ((process as NodeJS.Process & { readonly resourcesPath?: string }).resourcesPath || undefined);
  if (packagedResources) {
    const packagedCora = existingDirectory(NodePath.join(packagedResources, "cora"));
    if (packagedCora) return packagedCora;
  }

  const starts = options?.startDirs ?? [import.meta.dirname, process.cwd()];
  const visited = new Set<string>();
  for (const start of starts) {
    let current = NodePath.resolve(start);
    for (let depth = 0; depth <= MAX_WALK_UP; depth += 1) {
      if (visited.has(current)) break;
      visited.add(current);
      const candidate = existingDirectory(NodePath.join(current, "cora"));
      if (candidate && existingDirectory(NodePath.join(candidate, "skills"))) {
        return candidate;
      }
      const parent = NodePath.dirname(current);
      if (parent === current) break;
      current = parent;
    }
  }
  return undefined;
}

export function resolveCoraBaseDirFromEnv(
  env: Readonly<Record<string, string | undefined>> = process.env,
  homeDirectory?: string,
): string {
  const configured = env.T3CODE_HOME?.trim();
  if (configured) return NodePath.resolve(configured);
  const home = homeDirectory ?? env.HOME?.trim() ?? NodeOS.homedir();
  return NodePath.join(home, CORA_DEFAULT_HOME_DIR_NAME);
}

export function resolveCoraSyncedRepoDir(baseDir: string): string {
  return NodePath.join(baseDir, "cora-skills");
}

export function resolveCoraSkillRootsSync(
  env: Readonly<Record<string, string | undefined>> = process.env,
  options?: {
    readonly baseDir?: string | undefined;
    readonly bundledCoraRoot?: string | undefined;
    readonly homeDirectory?: string | undefined;
    readonly includeBundledInTests?: boolean | undefined;
  },
): ReadonlyArray<CoraSkillRoot> {
  const roots: CoraSkillRoot[] = [];
  const seen = new Set<string>();
  const add = (directory: string | undefined, source: CoraSkillSource) => {
    const valid = existingDirectory(directory);
    if (!valid) return;
    const resolved = NodePath.resolve(valid);
    if (seen.has(resolved)) return;
    seen.add(resolved);
    roots.push({ directory: resolved, source });
  };

  // 1. Explicit local directory override
  const envDir = env[CORA_SKILLS_DIR_ENV]?.trim();
  if (envDir) {
    add(NodePath.join(envDir, "skills"), "override");
    add(envDir, "override");
  }

  // 2. Synced company Git repository under Cora home
  const baseDir = options?.baseDir ?? resolveCoraBaseDirFromEnv(env, options?.homeDirectory);
  const syncedRepoDir = resolveCoraSyncedRepoDir(baseDir);
  add(NodePath.join(syncedRepoDir, "skills"), "synced");
  add(syncedRepoDir, "synced");

  // 3. Bundled skills shipped in `cora/skills/` (skip implicit repo fallback inside unit tests unless requested)
  const isVitest = Boolean(process.env.VITEST);
  const bundledRoot =
    options?.bundledCoraRoot ??
    (!isVitest || options?.includeBundledInTests ? resolveCoraBundledRoot() : undefined);
  if (bundledRoot) {
    add(NodePath.join(bundledRoot, "skills"), "bundled");
  }

  return roots;
}

export function parseCoraSkillFrontmatter(raw: string): {
  readonly name?: string;
  readonly description?: string;
  readonly category?: string;
  readonly tags: ReadonlyArray<string>;
} {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!match?.[1]) return { tags: [] };

  let name: string | undefined;
  let description: string | undefined;
  let category: string | undefined;
  const tags: string[] = [];
  let inTagsList = false;

  for (const rawLine of match[1].split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    if (inTagsList) {
      if (line.startsWith("- ")) {
        const tag = line
          .slice(2)
          .trim()
          .replace(/^["']|["']$/g, "");
        if (tag) tags.push(tag);
        continue;
      }
      inTagsList = false;
    }

    const kv = /^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/.exec(line);
    if (!kv?.[1]) continue;
    const key = kv[1].toLowerCase();
    const value = (kv[2] ?? "").trim().replace(/^["']|["']$/g, "");

    if (key === "name" && value) name = value;
    else if (key === "description" && value) description = value;
    else if (key === "category" && value) category = value;
    else if (key === "tags") {
      if (value.startsWith("[") && value.endsWith("]")) {
        for (const item of value.slice(1, -1).split(",")) {
          const cleaned = item.trim().replace(/^["']|["']$/g, "");
          if (cleaned) tags.push(cleaned);
        }
      } else if (value === "") {
        inTagsList = true;
      }
    }
  }

  return {
    ...(name !== undefined ? { name } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(category !== undefined ? { category } : {}),
    tags,
  };
}

export function discoverCoraSkillsFromRootsSync(
  roots: ReadonlyArray<CoraSkillRoot>,
): ReadonlyArray<CoraSkillEntry> {
  const skillsByName = new Map<string, CoraSkillEntry>();

  for (const root of roots) {
    let entries: ReadonlyArray<NodeFS.Dirent>;
    try {
      entries = NodeFS.readdirSync(root.directory, { withFileTypes: true });
    } catch {
      continue;
    }

    const sorted = [...entries].sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of sorted) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (entry.name.startsWith(".")) continue;
      const skillFile = NodePath.join(root.directory, entry.name, "SKILL.md");
      let raw: string;
      try {
        raw = NodeFS.readFileSync(skillFile, "utf8");
      } catch {
        continue;
      }
      const meta = parseCoraSkillFrontmatter(raw);
      const name = meta.name?.trim() || entry.name;
      if (skillsByName.has(name)) continue;
      skillsByName.set(name, {
        id: name,
        name,
        description: meta.description?.trim() || "",
        category: meta.category?.trim() || "general",
        tags: meta.tags,
        source: root.source,
        path: skillFile,
      });
    }
  }

  return [...skillsByName.values()].sort((left, right) => left.name.localeCompare(right.name));
}

function readPresetsFileSync(filePath: string): ReadonlyArray<CoraMcpPreset> {
  try {
    const raw = NodeFS.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as { presets?: unknown };
    if (!Array.isArray(parsed.presets)) return [];
    const results: CoraMcpPreset[] = [];
    for (const item of parsed.presets) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      if (
        typeof rec.id !== "string" ||
        typeof rec.name !== "string" ||
        (rec.transport !== "http" && rec.transport !== "stdio")
      ) {
        continue;
      }
      results.push({
        id: rec.id,
        name: rec.name,
        description: typeof rec.description === "string" ? rec.description : "",
        category: typeof rec.category === "string" ? rec.category : "general",
        transport: rec.transport,
        ...(typeof rec.url === "string" ? { url: rec.url } : {}),
        ...(typeof rec.command === "string" ? { command: rec.command } : {}),
        ...(Array.isArray(rec.args) && rec.args.every((arg) => typeof arg === "string")
          ? { args: rec.args }
          : {}),
      });
    }
    return results;
  } catch {
    return [];
  }
}

export function discoverCoraMcpPresetsSync(options?: {
  readonly baseDir?: string | undefined;
  readonly bundledCoraRoot?: string | undefined;
  readonly env?: Readonly<Record<string, string | undefined>> | undefined;
}): ReadonlyArray<CoraMcpPreset> {
  const env = options?.env ?? process.env;
  const baseDir = options?.baseDir ?? resolveCoraBaseDirFromEnv(env);
  const bundledRoot = options?.bundledCoraRoot ?? resolveCoraBundledRoot();
  const candidates = [
    env[CORA_SKILLS_DIR_ENV]?.trim()
      ? NodePath.join(env[CORA_SKILLS_DIR_ENV]!.trim(), "mcp-presets.json")
      : undefined,
    NodePath.join(resolveCoraSyncedRepoDir(baseDir), "mcp-presets.json"),
    bundledRoot ? NodePath.join(bundledRoot, "mcp-presets.json") : undefined,
  ];

  const byId = new Map<string, CoraMcpPreset>();
  for (const filePath of candidates) {
    if (!filePath) continue;
    for (const preset of readPresetsFileSync(filePath)) {
      if (!byId.has(preset.id)) byId.set(preset.id, preset);
    }
  }
  return [...byId.values()];
}
