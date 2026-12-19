import { useNavigate } from "@tanstack/react-router";
import { T, useGT, useLocale, useMessages } from "gt-react";
import { Code2Icon, MegaphoneIcon } from "lucide-react";
import { useState } from "react";

import { type ComposerThreadTarget, useComposerDraftStore } from "~/composerDraftStore";
import { cn } from "~/lib/utils";
import { Toggle, ToggleGroup } from "../ui/toggle-group";
import { STARTER_RECIPES, type StarterRecipe, type StarterRecipeCategory } from "./starterRecipes";

function isRecipeCategory(value: string | undefined): value is StarterRecipeCategory {
  return value === "marketing" || value === "software";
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
  const [category, setCategory] = useState<StarterRecipeCategory>("marketing");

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

  return (
    <section
      aria-label={gt`Starter templates`}
      className={cn("pointer-events-auto flex w-full flex-col gap-3", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          <T>Start from a recipe</T>
        </span>
        <ToggleGroup
          aria-label={gt`Starter template category`}
          variant="segmented"
          size="segmented"
          value={[category]}
          onValueChange={(values) => {
            const next = values[0];
            if (isRecipeCategory(next)) {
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
        </ToggleGroup>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visibleRecipes.map((recipe) => {
          const Icon = recipe.icon;
          return (
            <button
              key={recipe.id}
              type="button"
              onClick={() => handleSelectRecipe(recipe)}
              className="group flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:bg-accent/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-primary transition-colors group-hover:bg-background">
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
    </section>
  );
}
