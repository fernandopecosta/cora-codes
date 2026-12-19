import { Excalidraw } from "@excalidraw/excalidraw";
import { scopedProjectKey, scopeProjectRef } from "@t3tools/client-runtime/environment";
import { useGT, useLocale, useMessages } from "gt-react";
import { useEffect, useRef, useState, type RefObject } from "react";

import { writeTextToClipboard } from "../../hooks/useCopyToClipboard";
import { useHandleNewThread } from "../../hooks/useHandleNewThread";
import { useClientSettings } from "../../hooks/useSettings";
import { useStableCallback } from "../../hooks/useStableCallback";
import { useTheme } from "../../hooks/useTheme";
import { resolveWebLocaleSelection } from "../../i18n/locales";
import { workspaceAreaProps } from "../../lib/workspaceFocus";
import { useProjects } from "../../state/entities";
import { SidebarInset } from "../ui/sidebar";
import { stackedThreadToast, toastManager } from "../ui/toast";
import {
  exportBoardToExcalidrawJson,
  loadBoardInitialData,
  parseImportedExcalidrawJson,
  saveCanvasScene,
  useCanvasBoardStore,
  type CanvasBoardMeta,
} from "./canvasBoardStore";
import { applyCanvasTemplate, type CanvasTemplateId } from "./canvasTemplates";
import { sendCanvasToChat } from "./canvasToChatBridge";
import { CanvasToolbar } from "./CanvasToolbar";
import type {
  CanvasAppState,
  CanvasBinaryFiles,
  CanvasElements,
  CanvasExcalidrawAPI,
  CanvasUIOptions,
  PersistedCanvasScene,
} from "./canvasTypes";
import "./canvasTheme.css";

const EMPTY_BOARDS: ReadonlyArray<CanvasBoardMeta> = Object.freeze([]);
const SAVE_DEBOUNCE_MS = 400;

const EXCALIDRAW_UI_OPTIONS: CanvasUIOptions = {
  canvasActions: {
    changeViewBackgroundColor: true,
    clearCanvas: true,
    export: { saveFileToDisk: true },
    loadScene: false,
    saveAsImage: true,
    saveToActiveFile: false,
    toggleTheme: false,
  },
};

function resolveExcalidrawLangCode(languageSetting: string): string {
  const browserLocales = typeof navigator !== "undefined" ? navigator.languages : [];
  const systemLocales =
    typeof window !== "undefined"
      ? (window.desktopBridge?.getPreferredSystemLanguages() ?? [])
      : [];
  const { catalogLocale } = resolveWebLocaleSelection(
    languageSetting,
    browserLocales,
    systemLocales,
  );
  switch (catalogLocale) {
    case "pt-BR":
      return "pt-BR";
    case "es":
      return "es-ES";
    case "fr":
      return "fr-FR";
    case "de":
      return "de-DE";
    case "ja":
      return "ja-JP";
    case "ko":
      return "ko-KR";
    case "pl":
      return "pl-PL";
    case "ru":
      return "ru-RU";
    case "sv":
      return "sv-SE";
    case "zh":
      return "zh-CN";
    default:
      return "en";
  }
}

function buildSceneFingerprint(
  elements: CanvasElements,
  appState: CanvasAppState,
  files: CanvasBinaryFiles,
): string {
  let versionSum = 0;
  for (const element of elements) {
    versionSum += element.version + element.versionNonce;
  }
  const fileCount = Object.keys(files).length;
  return `${elements.length}:${versionSum}:${appState.viewBackgroundColor}:${appState.gridModeEnabled ? 1 : 0}:${fileCount}`;
}

function countSelectedElements(appState: CanvasAppState): number {
  let count = 0;
  for (const selected of Object.values(appState.selectedElementIds)) {
    if (selected) count++;
  }
  return count;
}

function captureLiveScene(api: CanvasExcalidrawAPI): PersistedCanvasScene {
  const appState = api.getAppState();
  return {
    elements: api.getSceneElements(),
    appState: {
      viewBackgroundColor: appState.viewBackgroundColor,
      gridModeEnabled: appState.gridModeEnabled,
    },
    files: api.getFiles(),
  };
}

interface CanvasSaveController {
  discardPendingSave: () => void;
}

interface CanvasEditorSurfaceProps {
  readonly scopeKey: string;
  readonly boardId: string;
  readonly theme: "light" | "dark";
  readonly langCode: string;
  readonly saveControllerRef: RefObject<CanvasSaveController | null>;
  readonly onApiReady: (api: CanvasExcalidrawAPI | null) => void;
  readonly onSelectionCountChange: (count: number) => void;
  readonly onBoardTouched: (scopeKey: string, boardId: string) => void;
}

function CanvasEditorSurface({
  scopeKey,
  boardId,
  theme,
  langCode,
  saveControllerRef,
  onApiReady,
  onSelectionCountChange,
  onBoardTouched,
}: CanvasEditorSurfaceProps) {
  const [initialData] = useState(() => loadBoardInitialData(scopeKey, boardId));
  const lastFingerprintRef = useRef<string | null>(null);
  const lastSelectionCountRef = useRef(0);
  const pendingSceneRef = useRef<PersistedCanvasScene | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const discardedRef = useRef(false);

  const discardPendingSave = useStableCallback(() => {
    discardedRef.current = true;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingSceneRef.current = null;
  });

  const flushPendingSave = useStableCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (discardedRef.current) {
      pendingSceneRef.current = null;
      return;
    }
    const pending = pendingSceneRef.current;
    if (!pending) return;
    pendingSceneRef.current = null;
    void saveCanvasScene(scopeKey, boardId, pending);
  });

  const handleApi = useStableCallback((api: CanvasExcalidrawAPI | null) => {
    onApiReady(api);
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- binds imperative save cancellation for import/delete and flushes pending debounced Excalidraw scene writes on unmount
  useEffect(() => {
    const controller: CanvasSaveController = { discardPendingSave };
    saveControllerRef.current = controller;
    return () => {
      if (saveControllerRef.current === controller) {
        saveControllerRef.current = null;
      }
      flushPendingSave();
      handleApi(null);
    };
  }, [discardPendingSave, flushPendingSave, handleApi, saveControllerRef]);

  const handleChange = useStableCallback(
    (elements: CanvasElements, appState: CanvasAppState, files: CanvasBinaryFiles) => {
      if (discardedRef.current) return;

      const selectedCount = countSelectedElements(appState);
      if (selectedCount !== lastSelectionCountRef.current) {
        lastSelectionCountRef.current = selectedCount;
        onSelectionCountChange(selectedCount);
      }

      const fingerprint = buildSceneFingerprint(elements, appState, files);
      if (lastFingerprintRef.current === null) {
        lastFingerprintRef.current = fingerprint;
        return;
      }
      if (fingerprint === lastFingerprintRef.current) {
        return;
      }
      lastFingerprintRef.current = fingerprint;

      pendingSceneRef.current = {
        elements,
        appState: {
          viewBackgroundColor: appState.viewBackgroundColor,
          gridModeEnabled: appState.gridModeEnabled,
        },
        files,
      };

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        if (discardedRef.current) {
          pendingSceneRef.current = null;
          return;
        }
        const pending = pendingSceneRef.current;
        if (!pending) return;
        pendingSceneRef.current = null;
        void saveCanvasScene(scopeKey, boardId, pending);
        onBoardTouched(scopeKey, boardId);
      }, SAVE_DEBOUNCE_MS);
    },
  );

  return (
    <div data-cora-canvas="" className="relative min-h-0 flex-1 w-full overflow-hidden isolate">
      <Excalidraw
        excalidrawAPI={handleApi}
        initialData={initialData}
        onChange={handleChange}
        theme={theme}
        langCode={langCode}
        UIOptions={EXCALIDRAW_UI_OPTIONS}
      />
    </div>
  );
}

export function CanvasPage() {
  const gt = useGT();
  const m = useMessages();
  const locale = useLocale();
  const { resolvedTheme } = useTheme();
  const languageSetting = useClientSettings((settings) => settings.language);
  const { defaultProjectRef, handleNewThread } = useHandleNewThread();
  const projects = useProjects();

  const scopeKey = defaultProjectRef ? scopedProjectKey(defaultProjectRef) : "global";
  const activeProject = defaultProjectRef
    ? (projects.find(
        (project) =>
          scopedProjectKey(scopeProjectRef(project.environmentId, project.id)) === scopeKey,
      ) ?? null)
    : null;
  const projectName = activeProject?.title ?? null;

  const boards = useCanvasBoardStore((state) => state.boardsByScope[scopeKey] ?? EMPTY_BOARDS);
  const activeBoardId = useCanvasBoardStore(
    (state) => state.activeBoardIdByScope[scopeKey] ?? null,
  );
  const ensureScope = useCanvasBoardStore((state) => state.ensureScope);
  const selectBoard = useCanvasBoardStore((state) => state.selectBoard);
  const createBoard = useCanvasBoardStore((state) => state.createBoard);
  const renameBoard = useCanvasBoardStore((state) => state.renameBoard);
  const duplicateBoard = useCanvasBoardStore((state) => state.duplicateBoard);
  const deleteBoard = useCanvasBoardStore((state) => state.deleteBoard);
  const touchBoard = useCanvasBoardStore((state) => state.touchBoard);

  const defaultBoardName = gt`Main board`;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- ensures every project workspace scope has an active default board entry in the registry
  useEffect(() => {
    if (boards.length === 0) {
      ensureScope(scopeKey, defaultBoardName);
    }
  }, [boards.length, defaultBoardName, ensureScope, scopeKey]);

  const activeBoard = boards.find((board) => board.id === activeBoardId) ?? boards[0] ?? null;

  const apiRef = useRef<CanvasExcalidrawAPI | null>(null);
  const saveControllerRef = useRef<CanvasSaveController | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [selectedCount, setSelectedCount] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [mountRevision, setMountRevision] = useState(0);

  const handleApiReady = (api: CanvasExcalidrawAPI | null) => {
    apiRef.current = api;
    setCanvasReady(api !== null);
    if (api === null) {
      setSelectedCount(0);
    }
  };

  const handleCreateBoard = () => {
    const nextNumber = boards.length + 1;
    const name = boards.length === 0 ? defaultBoardName : gt`Board ${{ number: nextNumber }}`;
    createBoard(scopeKey, { name });
    setSelectedCount(0);
  };

  const handleSelectBoard = (boardId: string) => {
    selectBoard(scopeKey, boardId);
    setSelectedCount(0);
  };

  const handleDuplicateBoard = (boardId: string) => {
    const api = apiRef.current;
    const sourceBoard = boards.find((board) => board.id === boardId);
    const liveScene = api && activeBoard?.id === boardId ? captureLiveScene(api) : null;
    const copyName = sourceBoard ? gt`${{ name: sourceBoard.name }} (copy)` : undefined;
    void duplicateBoard(scopeKey, boardId, liveScene, copyName).then((copy) => {
      if (copy) {
        setSelectedCount(0);
      }
    });
  };

  const handleDeleteBoard = (boardId: string) => {
    if (activeBoard?.id === boardId) {
      saveControllerRef.current?.discardPendingSave();
    }
    deleteBoard(scopeKey, boardId, defaultBoardName);
    setSelectedCount(0);
  };

  const handleApplyTemplate = (templateId: CanvasTemplateId) => {
    const api = apiRef.current;
    if (!api || !activeBoard) return;
    const elements = applyCanvasTemplate(api, templateId, m);
    setSelectedCount(0);
    void saveCanvasScene(scopeKey, activeBoard.id, {
      elements,
      appState: {
        viewBackgroundColor: api.getAppState().viewBackgroundColor,
        gridModeEnabled: api.getAppState().gridModeEnabled,
      },
      files: api.getFiles(),
    });
    touchBoard(scopeKey, activeBoard.id, templateId);
  };

  const handleExportJson = () => {
    const api = apiRef.current;
    if (!api || !activeBoard) return;
    const exported = exportBoardToExcalidrawJson(api, activeBoard.name);
    if (exported) {
      toastManager.add(
        stackedThreadToast({
          type: "success",
          title: gt`Board exported`,
          description: gt`The .excalidraw file was saved to your device.`,
        }),
      );
      return;
    }
    toastManager.add(
      stackedThreadToast({
        type: "error",
        title: gt`Could not export board`,
        description: gt`Please try again in a moment.`,
      }),
    );
  };

  const handleImportJsonFile = (file: File) => {
    if (!activeBoard) return;
    const targetBoardId = activeBoard.id;
    void file
      .text()
      .then(async (rawText) => {
        const parsed = parseImportedExcalidrawJson(rawText);
        if (!parsed) {
          toastManager.add(
            stackedThreadToast({
              type: "error",
              title: gt`Invalid file`,
              description: gt`Select an .excalidraw or JSON file exported from a board.`,
            }),
          );
          return;
        }
        saveControllerRef.current?.discardPendingSave();
        await saveCanvasScene(scopeKey, targetBoardId, parsed);
        touchBoard(scopeKey, targetBoardId);
        setSelectedCount(0);
        setMountRevision((revision) => revision + 1);
        toastManager.add(
          stackedThreadToast({
            type: "success",
            title: gt`Board imported`,
            description: gt`The file elements were loaded into the current board.`,
          }),
        );
      })
      .catch(() => {
        toastManager.add(
          stackedThreadToast({
            type: "error",
            title: gt`Invalid file`,
            description: gt`Select an .excalidraw or JSON file exported from a board.`,
          }),
        );
      });
  };

  const handleSendToChat = () => {
    const api = apiRef.current;
    if (!api || !activeBoard || isSending) return;
    setIsSending(true);
    void sendCanvasToChat({
      api,
      boardName: activeBoard.name,
      projectName,
      projectRef: defaultProjectRef,
      theme: resolvedTheme,
      locale,
      openNewThread: (projectRef, options) => handleNewThread(projectRef, options),
    }).then(
      async (result) => {
        setIsSending(false);
        if (result.status === "empty") {
          toastManager.add(
            stackedThreadToast({
              type: "info",
              title: gt`Board is empty`,
              description: gt`Add elements or apply a template before sending to chat.`,
            }),
          );
          return;
        }
        if (result.status === "no-project") {
          await writeTextToClipboard(result.brief).catch(() => {});
          toastManager.add(
            stackedThreadToast({
              type: "info",
              title: gt`Summary copied to clipboard`,
              description: gt`Open or create a project to send the board directly into a conversation.`,
            }),
          );
          return;
        }
        toastManager.add(
          stackedThreadToast({
            type: "success",
            title: gt`Board ready in chat`,
            description: result.hasImage
              ? gt`Structured summary and board image attached to the draft.`
              : gt`Structured board summary added to the draft.`,
          }),
        );
      },
      () => {
        setIsSending(false);
        toastManager.add(
          stackedThreadToast({
            type: "error",
            title: gt`Could not send board to chat`,
            description: gt`Try again or export the board manually.`,
          }),
        );
      },
    );
  };

  const excalidrawLangCode = resolveExcalidrawLangCode(languageSetting);
  const surfaceMountKey = activeBoard
    ? `${scopeKey}:${activeBoard.id}:${mountRevision}`
    : `${scopeKey}:initializing`;

  return (
    <SidebarInset
      {...workspaceAreaProps("canvas", 1)}
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        <CanvasToolbar
          projectName={projectName}
          boards={boards}
          activeBoard={activeBoard}
          selectedCount={selectedCount}
          canvasReady={canvasReady}
          isSending={isSending}
          onSelectBoard={handleSelectBoard}
          onCreateBoard={handleCreateBoard}
          onRenameBoard={(boardId, nextName) => renameBoard(scopeKey, boardId, nextName)}
          onDuplicateBoard={handleDuplicateBoard}
          onDeleteBoard={handleDeleteBoard}
          onApplyTemplate={handleApplyTemplate}
          onExportJson={handleExportJson}
          onImportJsonFile={handleImportJsonFile}
          onSendToChat={handleSendToChat}
        />

        {activeBoard ? (
          <CanvasEditorSurface
            key={surfaceMountKey}
            scopeKey={scopeKey}
            boardId={activeBoard.id}
            theme={resolvedTheme}
            langCode={excalidrawLangCode}
            saveControllerRef={saveControllerRef}
            onApiReady={handleApiReady}
            onSelectionCountChange={setSelectedCount}
            onBoardTouched={touchBoard}
          />
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center bg-background" />
        )}
      </div>
    </SidebarInset>
  );
}
