import { type EnvironmentId, type McpServerConfig, type McpServers } from "@t3tools/contracts";
import type { CoraMcpPreset } from "@t3tools/shared/coraSkills";
import { T, useGT } from "gt-react";
import { CheckIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { useAtomCommand } from "~/state/use-atom-command";
import { serverEnvironment } from "~/state/server";
import { Button } from "../ui/button";
import { toastManager } from "../ui/toast";
import { SettingsRow, SettingsSection } from "../settings/settingsLayout";
import { useCoraCatalog } from "./useCoraCatalog";

function toMcpServerConfig(preset: CoraMcpPreset): McpServerConfig | null {
  if (preset.transport === "http" && preset.url) {
    return {
      enabled: true,
      transport: {
        type: "http",
        url: preset.url,
        headers: [],
      },
    };
  }
  if (preset.transport === "stdio" && preset.command) {
    return {
      enabled: true,
      transport: {
        type: "stdio",
        command: preset.command,
        args: [...(preset.args ?? [])],
        env: [],
      },
    };
  }
  return null;
}

export function CompanyMcpPresetsSection({
  environmentId,
  existingServers,
  canAdd,
  onAdded,
}: {
  readonly environmentId: EnvironmentId;
  readonly existingServers: McpServers;
  readonly canAdd: boolean;
  readonly onAdded?: (name: string, config: McpServerConfig) => void;
}) {
  const gt = useGT();
  const { catalog } = useCoraCatalog();
  const updateSettings = useAtomCommand(serverEnvironment.updateSettings, {
    label: "cora mcp preset add",
  });
  const [addingId, setAddingId] = useState<string | null>(null);

  if (catalog.mcpPresets.length === 0) return null;

  const handleAdd = async (preset: CoraMcpPreset) => {
    const config = toMcpServerConfig(preset);
    if (!config) return;
    setAddingId(preset.id);
    try {
      await updateSettings({
        environmentId,
        input: {
          patch: {
            mcpServers: {
              ...existingServers,
              [preset.id]: config,
            },
          },
        },
      });
      onAdded?.(preset.id, config);
      toastManager.add({
        type: "success",
        title: gt`Added ${{ name: preset.name }}`,
      });
    } catch {
      toastManager.add({
        type: "error",
        title: gt`Could not add ${{ name: preset.name }}`,
      });
    } finally {
      setAddingId(null);
    }
  };

  return (
    <SettingsSection
      id="cora-mcp-presets"
      title={gt`Company tool presets`}
      description={gt`Pre-configured MCP servers curated by your team in cora/mcp-presets.json.`}
    >
      {catalog.mcpPresets.map((preset) => {
        const alreadyAdded = Object.prototype.hasOwnProperty.call(existingServers, preset.id);
        const isAdding = addingId === preset.id;
        return (
          <SettingsRow
            key={preset.id}
            title={preset.name}
            description={preset.description || preset.url || preset.command || ""}
            control={
              alreadyAdded ? (
                <Button size="sm" variant="ghost" disabled>
                  <CheckIcon aria-hidden />
                  <T>Added</T>
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canAdd || isAdding}
                  onClick={() => void handleAdd(preset)}
                >
                  <PlusIcon aria-hidden />
                  <T>Add</T>
                </Button>
              )
            }
          />
        );
      })}
    </SettingsSection>
  );
}
