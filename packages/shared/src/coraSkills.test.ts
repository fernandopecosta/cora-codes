// oxlint-disable effecttsgo/node-builtin-import -- Test fixture setup uses temporary directories.
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { describe, expect, it } from "vite-plus/test";

import {
  CORA_SKILLS_DIR_ENV,
  discoverCoraMcpPresetsSync,
  discoverCoraSkillsFromRootsSync,
  parseCoraSkillFrontmatter,
  resolveCoraBundledRoot,
  resolveCoraSkillRootsSync,
  resolveCoraSyncedRepoDir,
} from "./coraSkills.ts";

describe("coraSkills", () => {
  it("parses YAML frontmatter metadata including tags", () => {
    const parsed = parseCoraSkillFrontmatter(
      [
        "---",
        "name: cora-release",
        "description: Internal release checklist.",
        "category: software",
        "tags:",
        "  - ops",
        "  - release",
        "---",
        "# Body",
      ].join("\n"),
    );
    expect(parsed).toEqual({
      name: "cora-release",
      description: "Internal release checklist.",
      category: "software",
      tags: ["ops", "release"],
    });
  });

  it("discovers bundled skills in the repository root", () => {
    const bundled = resolveCoraBundledRoot();
    expect(bundled).toBeDefined();
    const roots = resolveCoraSkillRootsSync(
      {},
      { baseDir: "/nonexistent/cora-home", includeBundledInTests: true },
    );
    const skills = discoverCoraSkillsFromRootsSync(roots);
    expect(skills.some((skill) => skill.name === "cora-code-review")).toBe(true);
    expect(skills.some((skill) => skill.name === "cora-design-system")).toBe(true);
  });

  it("applies hybrid precedence: override > synced > bundled", () => {
    const tempRoot = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "cora-skills-test-"));
    try {
      const baseDir = NodePath.join(tempRoot, "home");
      const overrideDir = NodePath.join(tempRoot, "override");
      const bundledRoot = NodePath.join(tempRoot, "bundled-cora");
      const syncedRoot = NodePath.join(resolveCoraSyncedRepoDir(baseDir), "skills");

      for (const [dir, desc] of [
        [NodePath.join(bundledRoot, "skills", "shared-skill"), "from bundled"],
        [NodePath.join(syncedRoot, "shared-skill"), "from synced"],
        [NodePath.join(overrideDir, "shared-skill"), "from override"],
        [NodePath.join(syncedRoot, "synced-only"), "synced skill"],
      ] as const) {
        NodeFS.mkdirSync(dir, { recursive: true });
        NodeFS.writeFileSync(
          NodePath.join(dir, "SKILL.md"),
          `---\nname: ${NodePath.basename(dir)}\ndescription: ${desc}\n---\n`,
        );
      }

      const roots = resolveCoraSkillRootsSync(
        { [CORA_SKILLS_DIR_ENV]: overrideDir },
        { baseDir, bundledCoraRoot: bundledRoot },
      );
      const skills = discoverCoraSkillsFromRootsSync(roots);
      const byName = new Map(skills.map((skill) => [skill.name, skill]));

      expect(byName.get("shared-skill")?.source).toBe("override");
      expect(byName.get("shared-skill")?.description).toBe("from override");
      expect(byName.get("synced-only")?.source).toBe("synced");
    } finally {
      NodeFS.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it("loads company MCP presets with synced presets overriding bundled presets", () => {
    const tempRoot = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "cora-presets-test-"));
    try {
      const baseDir = NodePath.join(tempRoot, "home");
      const bundledRoot = NodePath.join(tempRoot, "bundled-cora");
      const syncedRepo = resolveCoraSyncedRepoDir(baseDir);
      NodeFS.mkdirSync(bundledRoot, { recursive: true });
      NodeFS.mkdirSync(syncedRepo, { recursive: true });

      NodeFS.writeFileSync(
        NodePath.join(bundledRoot, "mcp-presets.json"),
        JSON.stringify({
          presets: [
            {
              id: "internal-crm",
              name: "CRM Bundled",
              description: "old",
              category: "ops",
              transport: "http",
              url: "https://old.internal/mcp",
            },
          ],
        }),
      );
      NodeFS.writeFileSync(
        NodePath.join(syncedRepo, "mcp-presets.json"),
        JSON.stringify({
          presets: [
            {
              id: "internal-crm",
              name: "CRM Live",
              description: "new",
              category: "ops",
              transport: "http",
              url: "https://live.internal/mcp",
            },
          ],
        }),
      );

      const presets = discoverCoraMcpPresetsSync({
        baseDir,
        bundledCoraRoot: bundledRoot,
        env: {},
      });
      expect(presets).toHaveLength(1);
      expect(presets[0]?.name).toBe("CRM Live");
      expect(presets[0]?.url).toBe("https://live.internal/mcp");
    } finally {
      NodeFS.rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
