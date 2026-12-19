import { T, useGT } from "gt-react";
import { SlidersHorizontalIcon } from "lucide-react";

import { cn } from "~/lib/utils";
import { type UxMode, useUxModeStore } from "../../uxModeStore";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { Toggle, ToggleGroup } from "../ui/toggle-group";

function isUxMode(value: string | undefined): value is UxMode {
  return value === "simple" || value === "advanced";
}

export function UxModeToggle({ className }: { readonly className?: string }) {
  const gt = useGT();
  const mode = useUxModeStore((state) => state.mode);
  const setMode = useUxModeStore((state) => state.setMode);

  const tooltipLabel =
    mode === "simple"
      ? gt`Switch to Advanced mode to reveal Git branches, worktrees, diffs, terminal drawers, and developer controls.`
      : gt`Switch to Simple mode for a calmer workspace focused on conversations, projects, and the Infinite Canvas.`;

  return (
    <SharedTooltipTrigger
      render={<div className={cn("flex w-full shrink-0 items-center", className)} />}
      label={tooltipLabel}
      side="top"
    >
      <ToggleGroup
        aria-label={gt`Workspace mode`}
        className="w-full"
        variant="segmented"
        size="segmented"
        value={[mode]}
        onValueChange={(values) => {
          const next = values[0];
          if (isUxMode(next)) {
            setMode(next);
          }
        }}
      >
        <Toggle value="simple" className="flex-1" aria-label={gt`Simple mode`}>
          <T context="workspace simplicity mode">Simple</T>
        </Toggle>
        <Toggle value="advanced" className="flex-1" aria-label={gt`Advanced mode`}>
          <T context="workspace developer mode">Advanced</T>
        </Toggle>
      </ToggleGroup>
    </SharedTooltipTrigger>
  );
}

export function AdvancedModeRevealButton({ className }: { readonly className?: string }) {
  const gt = useGT();
  const setMode = useUxModeStore((state) => state.setMode);

  return (
    <SharedTooltipTrigger
      render={
        <Button
          size="compact"
          variant="ghost-muted"
          className={cn("shrink-0", className)}
          onClick={() => setMode("advanced")}
          aria-label={gt`Switch to Advanced mode`}
        />
      }
      label={gt`Show Git, terminal, diffs, and developer controls`}
      side="bottom"
    >
      <SlidersHorizontalIcon className="size-3.5" />
      <span>
        <T context="workspace developer mode">Advanced</T>
      </span>
    </SharedTooltipTrigger>
  );
}
