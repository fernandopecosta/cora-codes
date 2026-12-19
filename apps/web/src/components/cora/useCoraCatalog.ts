import type { CoraCatalogResponse } from "@t3tools/shared/coraSkills";
import { useEffect, useState } from "react";

const EMPTY_CATALOG: CoraCatalogResponse = {
  skills: [],
  mcpPresets: [],
  syncConfigured: false,
  lastSyncedAt: null,
  lastSyncError: null,
};

let cachedCatalog: CoraCatalogResponse | null = null;

function isCoraCatalogResponse(value: unknown): value is CoraCatalogResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CoraCatalogResponse>;
  return Array.isArray(candidate.skills) && Array.isArray(candidate.mcpPresets);
}

export function useCoraCatalog() {
  const [catalog, setCatalog] = useState<CoraCatalogResponse>(cachedCatalog ?? EMPTY_CATALOG);
  const [loading, setLoading] = useState(cachedCatalog === null);
  const [syncing, setSyncing] = useState(false);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- fetches the server's Cora skills and MCP presets catalog over HTTP
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/cora/catalog", {
          credentials: "include",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) return;
        const json: unknown = await response.json();
        if (active && isCoraCatalogResponse(json)) {
          cachedCatalog = json;
          setCatalog(json);
        }
      } catch {
        // Catalog degrades gracefully to empty when unreachable.
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const syncSkills = async () => {
    setSyncing(true);
    try {
      const response = await fetch("/api/cora/skills/sync", {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return false;
      const json: unknown = await response.json();
      if (isCoraCatalogResponse(json)) {
        cachedCatalog = json;
        setCatalog(json);
        return json.lastSyncError === null;
      }
      return false;
    } catch {
      return false;
    } finally {
      setSyncing(false);
    }
  };

  return { catalog, loading, syncing, syncSkills } as const;
}
