import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

import { defineConfig } from "blume";

const DOCS_ROOT = NodePath.resolve(import.meta.dirname, "../../docs/user");

// The sidebar follows the "Documentation index" section of README.md.
function sidebarFromReadme() {
  const readme = NodeFS.readFileSync(NodePath.join(DOCS_ROOT, "README.md"), "utf8");
  const groups: { label: string; items: string[] }[] = [];
  let inIndex = false;
  for (const rawLine of readme.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (/^##\s+Documentation index$/i.test(line)) {
      inIndex = true;
      continue;
    }
    if (!inIndex) continue;
    if (/^##\s/.test(line)) break;
    const heading = /^###\s+(.+)$/.exec(line);
    if (heading?.[1]) {
      groups.push({ label: heading[1], items: [] });
      continue;
    }
    const slug = /^-\s+\[[^\]]+\]\(\.\/([^)#]+)\.md/.exec(line)?.[1];
    if (slug) groups.at(-1)?.items.push(`/${slug}`);
  }
  return ["/", ...groups];
}

export default defineConfig({
  title: "Cora Codes Docs",
  description: "How to install, use, and run Cora Codes, the control plane for coding agents.",
  logo: {
    image: "/logo.svg",
    text: "Cora Codes",
    href: "https://github.com/fernandopecosta/cora-codes",
  },
  github: { owner: "fernandopecosta", repo: "cora-codes", dir: "apps/docs" },
  theme: { mode: "dark", toggle: false },
  content: { root: DOCS_ROOT },
  navigation: {
    sidebar: sidebarFromReadme(),
    actions: [
      { href: "https://github.com/fernandopecosta/cora-codes/releases", label: "Download" },
    ],
    repo: false,
  },
  footer: {
    copyright: `© ${new Date().getFullYear()} Cora Codes · MIT licensed`,
    links: [
      { label: "GitHub", href: "https://github.com/fernandopecosta/cora-codes" },
      { label: "Download", href: "https://github.com/fernandopecosta/cora-codes/releases" },
      { label: "Issues", href: "https://github.com/fernandopecosta/cora-codes/issues" },
    ],
  },
  ai: { openInChat: false },
  feedback: false,
  seo: { robots: false },
  deployment: { site: "https://github.com/fernandopecosta/cora-codes", base: "/docs" },
});
