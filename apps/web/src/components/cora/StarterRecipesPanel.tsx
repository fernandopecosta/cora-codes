import type { CoraSkillEntry } from "@t3tools/shared/coraSkills";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT, useLocale, useMessages } from "gt-react";
import { BookOpenIcon, Code2Icon, MegaphoneIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";

import { type ComposerThreadTarget, useComposerDraftStore } from "~/composerDraftStore";
import { cn } from "~/lib/utils";
import { Button } from "../ui/button";
import { toastManager } from "../ui/toast";
import { Toggle, ToggleGroup } from "../ui/toggle-group";
import { STARTER_RECIPES, type StarterRecipe, type StarterRecipeCategory } from "./starterRecipes";
import { useCoraCatalog } from "./useCoraCatalog";

type PanelCategory = StarterRecipeCategory | "skills";

function isPanelCategory(value: string | undefined): value is PanelCategory {
  return value === "marketing" || value === "software" || value === "skills";
}

export interface StarterRecipesPanelProps {
  readonly composerDraftTarget: ComposerThreadTarget;
  readonly onFocusComposer: () => void;
  readonly className?: string;
}

export function StarterRecipesPanel({
  composerDraftTarget,
  onFocusComposer,
  className,
}: StarterRecipesPanelProps) {
  const gt = useGT();
  const messages = useMessages();
  const locale = useLocale();
  const navigate = useNavigate();
  const [category, setCategory] = useState<PanelCategory>("marketing");
  const { catalog, syncing, syncSkills } = useCoraCatalog();

  const visibleRecipes = STARTER_RECIPES.filter((recipe) => recipe.category === category);
  const preferPortuguese = locale.toLowerCase().startsWith("pt");

  const handleSelectRecipe = (recipe: StarterRecipe) => {
    if (recipe.action === "canvas") {
      void navigate({ href: "/canvas" });
      return;
    }
    const prompt = preferPortuguese ? (recipe.promptPt ?? "") : (recipe.promptEn ?? "");
    if (prompt.length === 0) return;
    useComposerDraftStore.getState().setPrompt(composerDraftTarget, prompt);
    onFocusComposer();
  };

  const handleSelectSkill = (skill: CoraSkillEntry) => {
    const prompt = preferPortuguese
      ? `Use a skill da empresa \`${skill.name}\` (leia \`${skill.path}\` antes de começar):\n\n`
      : `Use the company skill \`${skill.name}\` (read \`${skill.path}\` before starting):\n\n`;
    useComposerDraftStore.getState().setPrompt(composerDraftTarget, prompt);
    onFocusComposer();
  };

  const handleSyncSkills = async () => {
    const ok = await syncSkills();
    toastManager.add({
      type: ok ? "success" : "error",
      title: ok ? gt`Company skills synced` : gt`Could not sync company skills`,
    });
  };

  return (
    <section
      aria-label={gt`Starter templates`}
      className={cn("pointer-events-auto flex w-full flex-col gap-3", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {category === "skills" ? <T>Company skills</T> : <T>Start from a recipe</T>}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {category === "skills" && catalog.syncConfigured ? (
            <Button
              size="xs"
              variant="outline"
              disabled={syncing}
              onClick={() => void handleSyncSkills()}
            >
              <RefreshCwIcon aria-hidden className={cn("size-3", syncing && "animate-spin")} />
              <T>Sync</T>
            </Button>
          ) : null}
          <ToggleGroup
            aria-label={gt`Starter template category`}
            variant="segmented"
            size="segmented"
            value={[category]}
            onValueChange={(values) => {
              const next = values[0];
              if (isPanelCategory(next)) {
                setCategory(next);
              }
            }}
          >
            <Toggle value="marketing" aria-label={gt`Marketing & Content`}>
              <MegaphoneIcon className="size-3.5" />
              <span>
                <T>Marketing & Content</T>
              </span>
            </Toggle>
            <Toggle value="software" aria-label={gt`Software & Product`}>
              <Code2Icon className="size-3.5" />
              <span>
                <T>Software & Product</T>
              </span>
            </Toggle>
            <Toggle value="skills" aria-label={gt`Company Skills`}>
              <BookOpenIcon className="size-3.5" />
              <span>
                <T>Company Skills</T>
              </span>
            </Toggle>
          </ToggleGroup>
        </div>
      </div>

      {category === "skills" ? (
        catalog.skills.length === 0 ? (
          <div className="ethereal-card rounded-2xl border border-dashed border-border/80 p-4 text-xs text-muted-foreground">
            <T>
              No company skills found yet. Add skills under <code>cora/skills/</code> or set{" "}
              <code>CORA_SKILLS_REPO_URL</code> to sync a team repository.
            </T>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {catalog.skills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => handleSelectSkill(skill)}
                className="ethereal-card group flex cursor-pointer items-start gap-3 rounded-2xl border border-border/75 p-3.5 text-left transition-all duration-200 hover:border-primary/35 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                  <BookOpenIcon aria-hidden className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-mono text-sm font-medium text-foreground">
                      {skill.name}
                    </span>
                    <span className="shrink-0 rounded-full bg-muted/90 px-1.5 py-0.5 text-3xs text-muted-foreground">
                      {skill.source === "synced"
                        ? gt`Synced`
                        : skill.source === "override"
                          ? gt`Local`
                          : gt`Team`}
                    </span>
                  </span>
                  {skill.description ? (
                    <span className="line-clamp-2 text-xs text-muted-foreground">
                      {skill.description}
                    </span>
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {visibleRecipes.map((recipe) => {
            const Icon = recipe.icon;
            return (
              <button
                key={recipe.id}
                type="button"
                onClick={() => handleSelectRecipe(recipe)}
                className="ethereal-card group flex cursor-pointer items-start gap-3 rounded-2xl border border-border/75 p-3.5 text-left transition-all duration-200 hover:border-primary/35 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                  <Icon aria-hidden className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium text-foreground">
                    {messages(recipe.title)}
                  </span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {messages(recipe.description)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
