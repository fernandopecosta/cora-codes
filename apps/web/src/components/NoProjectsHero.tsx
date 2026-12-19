import { useNavigate } from "@tanstack/react-router";
import { workspaceAreaProps } from "../lib/workspaceFocus";
import { T, useGT } from "gt-react";
import { MessageSquareDashedIcon, PenToolIcon, PlusIcon } from "lucide-react";

import { openCommandPalette } from "../commandPaletteBus";
import { isElectron } from "../env";
import { useScratchProject } from "../hooks/useScratchProject";
import { usePrimaryEnvironmentId } from "../state/environments";
import { CoraEmblem } from "./CoraWordmark";
import { Button } from "./ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "./ui/empty";
import { SidebarInset } from "./ui/sidebar";
import { WorkspacePageHeader } from "./WorkspacePageHeader";

export function NoProjectsHero() {
  const gt = useGT();
  const navigate = useNavigate();
  const contentArea = workspaceAreaProps("home", 1, gt`Home`);
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const { scratchEnvironmentId, startScratchThread } = useScratchProject();
  const scratchTargetEnvironmentId = scratchEnvironmentId(primaryEnvironmentId);

  return (
    <SidebarInset
      {...contentArea}
      role="main"
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden bg-background">
        <div aria-hidden className="ethereal-hero-aura pointer-events-none absolute inset-0 z-0" />
        {/* The desktop window only moves where CSS opts in, so keep a titlebar strip. */}
        {isElectron ? <WorkspacePageHeader electron /> : null}
        <Empty size="hero" className="relative z-10 flex-1">
          <div className="w-full max-w-lg px-8 py-12">
            <EmptyHeader className="max-w-none">
              <div className="mb-5 flex justify-center">
                <CoraEmblem aria-hidden className="ethereal-emblem-halo size-14 rounded-2xl" />
              </div>
              <EmptyTitle>
                <span className="font-serif font-normal tracking-tight">
                  <T>Build software and marketing apps with Cora Codes</T>
                </span>
              </EmptyTitle>
              <EmptyDescription>
                {scratchTargetEnvironmentId === null
                  ? gt`Add a project to start your first conversation, or sketch ideas on the Infinite Canvas.`
                  : gt`Add a project, start a quick conversation, or sketch ideas on the Infinite Canvas.`}
              </EmptyDescription>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={() => openCommandPalette({ open: "add-project" })}>
                  <PlusIcon className="size-4" />
                  <T>Add project</T>
                </Button>
                {scratchTargetEnvironmentId === null ? null : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void startScratchThread(scratchTargetEnvironmentId)}
                  >
                    <MessageSquareDashedIcon className="size-4" />
                    <T>Start without a project</T>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void navigate({ href: "/canvas" })}
                >
                  <PenToolIcon className="size-4" />
                  <T>Open Infinite Canvas</T>
                </Button>
              </div>
            </EmptyHeader>
          </div>
        </Empty>
      </div>
    </SidebarInset>
  );
}
