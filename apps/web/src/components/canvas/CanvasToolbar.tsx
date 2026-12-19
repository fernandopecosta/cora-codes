import { T, Var, useGT, useMessages } from "gt-react";
import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  CpuIcon,
  DownloadIcon,
  FileIcon,
  LayoutGridIcon,
  LayoutTemplateIcon,
  LayersIcon,
  MegaphoneIcon,
  PencilIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { isElectron } from "~/env";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogAction,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import {
  Menu,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemLabel,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "../ui/menu";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { Spinner } from "../ui/spinner";
import { WorkspacePageHeader } from "../WorkspacePageHeader";
import type { CanvasBoardMeta } from "./canvasBoardStore";
import { CANVAS_TEMPLATES, type CanvasTemplateId } from "./canvasTemplates";

interface CanvasToolbarProps {
  readonly projectName: string | null;
  readonly boards: ReadonlyArray<CanvasBoardMeta>;
  readonly activeBoard: CanvasBoardMeta | null;
  readonly selectedCount: number;
  readonly canvasReady: boolean;
  readonly isSending: boolean;
  readonly onSelectBoard: (boardId: string) => void;
  readonly onCreateBoard: () => void;
  readonly onRenameBoard: (boardId: string, nextName: string) => void;
  readonly onDuplicateBoard: (boardId: string) => void;
  readonly onDeleteBoard: (boardId: string) => void;
  readonly onApplyTemplate: (templateId: CanvasTemplateId) => void;
  readonly onExportJson: () => void;
  readonly onImportJsonFile: (file: File) => void;
  readonly onSendToChat: () => void;
}

function TemplateCategoryIcon({
  category,
}: {
  readonly category: "marketing" | "software" | "general";
}) {
  switch (category) {
    case "marketing":
      return <MegaphoneIcon className="size-4 shrink-0 text-muted-foreground" />;
    case "software":
      return <CpuIcon className="size-4 shrink-0 text-muted-foreground" />;
    case "general":
      return <FileIcon className="size-4 shrink-0 text-muted-foreground" />;
  }
}

export function CanvasToolbar({
  projectName,
  boards,
  activeBoard,
  selectedCount,
  canvasReady,
  isSending,
  onSelectBoard,
  onCreateBoard,
  onRenameBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onApplyTemplate,
  onExportJson,
  onImportJsonFile,
  onSendToChat,
}: CanvasToolbarProps) {
  const gt = useGT();
  const m = useMessages();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");

  const marketingTemplates = CANVAS_TEMPLATES.filter((item) => item.category === "marketing");
  const softwareTemplates = CANVAS_TEMPLATES.filter((item) => item.category === "software");
  const generalTemplates = CANVAS_TEMPLATES.filter((item) => item.category === "general");

  const openRenameDialog = () => {
    if (!activeBoard) return;
    setRenameDraft(activeBoard.name);
    setRenameDialogOpen(true);
  };

  const handleRenameSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!activeBoard) return;
    const trimmed = renameDraft.trim();
    if (!trimmed) return;
    onRenameBoard(activeBoard.id, trimmed);
    setRenameDialogOpen(false);
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    onImportJsonFile(file);
  };

  const boardButtonLabel = activeBoard?.name ?? gt`Main board`;

  return (
    <>
      <WorkspacePageHeader electron={isElectron} className="border-b bg-background">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="hidden min-w-0 items-center gap-1.5 text-sm font-medium text-foreground md:flex">
            <LayoutGridIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">
              <T>Infinite Canvas</T>
            </span>
            {projectName ? (
              <span className="truncate text-xs font-normal text-muted-foreground">
                / {projectName}
              </span>
            ) : null}
          </div>

          <Menu>
            <MenuTrigger
              render={<Button size="sm" variant="outline" aria-label={gt`Select board`} />}
            >
              <span className="max-w-40 truncate sm:max-w-52">{boardButtonLabel}</span>
              <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
            </MenuTrigger>
            <MenuPopup align="start">
              <MenuGroup>
                <MenuGroupLabel>
                  <T>Project boards</T>
                </MenuGroupLabel>
                {boards.map((board) => {
                  const isActive = board.id === activeBoard?.id;
                  return (
                    <MenuItem key={board.id} onClick={() => onSelectBoard(board.id)}>
                      {isActive ? (
                        <CheckIcon className="size-3.5 shrink-0 text-foreground" />
                      ) : (
                        <span className="inline-block size-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <MenuItemLabel>{board.name}</MenuItemLabel>
                    </MenuItem>
                  );
                })}
              </MenuGroup>
              <MenuSeparator />
              <MenuItem onClick={onCreateBoard}>
                <PlusIcon />
                <MenuItemLabel>
                  <T>New board</T>
                </MenuItemLabel>
              </MenuItem>
              {activeBoard ? (
                <>
                  <MenuItem onClick={openRenameDialog}>
                    <PencilIcon />
                    <MenuItemLabel>
                      <T>Rename board</T>
                    </MenuItemLabel>
                  </MenuItem>
                  <MenuItem onClick={() => onDuplicateBoard(activeBoard.id)}>
                    <CopyIcon />
                    <MenuItemLabel>
                      <T>Duplicate board</T>
                    </MenuItemLabel>
                  </MenuItem>
                  <MenuSeparator />
                  <MenuItem variant="destructive" onClick={() => onDeleteBoard(activeBoard.id)}>
                    <Trash2Icon />
                    <MenuItemLabel>
                      <T>Delete board</T>
                    </MenuItemLabel>
                  </MenuItem>
                </>
              ) : null}
            </MenuPopup>
          </Menu>

          <Menu>
            <MenuTrigger
              render={
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!canvasReady}
                  aria-label={gt`Apply template`}
                />
              }
            >
              <LayersIcon />
              <span className="hidden sm:inline">
                <T>Apply template</T>
              </span>
              <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
            </MenuTrigger>
            <MenuPopup align="start">
              <MenuGroup>
                <MenuGroupLabel>
                  <T>Marketing & Product</T>
                </MenuGroupLabel>
                {marketingTemplates.map((template) => (
                  <MenuItem key={template.id} onClick={() => onApplyTemplate(template.id)}>
                    {template.id === "landing-wireframe" ? (
                      <LayoutTemplateIcon className="size-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <TemplateCategoryIcon category={template.category} />
                    )}
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-medium text-foreground">
                        {m(template.label)}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {m(template.description)}
                      </span>
                    </div>
                  </MenuItem>
                ))}
              </MenuGroup>
              <MenuSeparator />
              <MenuGroup>
                <MenuGroupLabel>
                  <T>Engineering</T>
                </MenuGroupLabel>
                {softwareTemplates.map((template) => (
                  <MenuItem key={template.id} onClick={() => onApplyTemplate(template.id)}>
                    <TemplateCategoryIcon category={template.category} />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-medium text-foreground">
                        {m(template.label)}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {m(template.description)}
                      </span>
                    </div>
                  </MenuItem>
                ))}
              </MenuGroup>
              <MenuSeparator />
              {generalTemplates.map((template) => (
                <MenuItem key={template.id} onClick={() => onApplyTemplate(template.id)}>
                  <TemplateCategoryIcon category={template.category} />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium text-foreground">
                      {m(template.label)}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {m(template.description)}
                    </span>
                  </div>
                </MenuItem>
              ))}
            </MenuPopup>
          </Menu>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".excalidraw,.json,application/json"
            className="hidden"
            onChange={handleFileInputChange}
          />

          <SharedTooltipTrigger
            label={gt`Import .excalidraw or JSON file`}
            side="bottom"
            render={
              <Button
                size="icon-sm"
                variant="ghost"
                disabled={!canvasReady}
                aria-label={gt`Import board`}
                onClick={() => fileInputRef.current?.click()}
              />
            }
          >
            <UploadIcon />
          </SharedTooltipTrigger>

          <SharedTooltipTrigger
            label={gt`Export board as .excalidraw`}
            side="bottom"
            render={
              <Button
                size="icon-sm"
                variant="ghost"
                disabled={!canvasReady}
                aria-label={gt`Export board`}
                onClick={onExportJson}
              />
            }
          >
            <DownloadIcon />
          </SharedTooltipTrigger>

          <Button
            size="sm"
            variant="default"
            disabled={!canvasReady || isSending}
            onClick={onSendToChat}
          >
            {isSending ? <Spinner size="sm" /> : <SendIcon />}
            <span>
              {selectedCount > 0 ? (
                <T>
                  Send selection (<Var>{selectedCount}</Var>)
                </T>
              ) : (
                <T>Send to Chat</T>
              )}
            </span>
          </Button>
        </div>
      </WorkspacePageHeader>

      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogPopup>
          <form onSubmit={handleRenameSubmit}>
            <DialogHeader>
              <DialogTitle>
                <T>Rename board</T>
              </DialogTitle>
              <DialogDescription>
                <T>Choose a clear name to organize your flows and ideas in this project.</T>
              </DialogDescription>
            </DialogHeader>
            <DialogPanel>
              <Input
                autoFocus
                value={renameDraft}
                onValueChange={setRenameDraft}
                placeholder={gt`e.g. Q3 Campaign or API Architecture`}
                aria-label={gt`Board name`}
              />
            </DialogPanel>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                <T>Cancel</T>
              </DialogClose>
              <DialogAction type="submit" disabled={renameDraft.trim().length === 0}>
                <T>Save name</T>
              </DialogAction>
            </DialogFooter>
          </form>
        </DialogPopup>
      </Dialog>
    </>
  );
}
