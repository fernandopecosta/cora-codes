import { serializeAsJSON } from "@excalidraw/excalidraw";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { createMemoryStorage } from "../../lib/storage";
import { randomUUID } from "../../lib/utils";
import type { CanvasTemplateId } from "./canvasTemplates";
import {
  CORA_CANVAS_DEFAULT_BG,
  type CanvasBinaryFiles,
  type CanvasElements,
  type CanvasExcalidrawAPI,
  type CanvasInitialDataState,
  type PersistedCanvasAppState,
  type PersistedCanvasScene,
} from "./canvasTypes";

const CANVAS_BOARDS_STORAGE_KEY = "cora.canvas.boards.v1";
const CANVAS_SCENE_IDB_NAME = "cora-canvas-scenes-v1";
const CANVAS_SCENE_IDB_STORE = "scenes";
const CANVAS_SCENE_LS_PREFIX = "cora.canvas.scene.";
const DEFAULT_BOARD_NAME = "Quadro principal";

export interface CanvasBoardMeta {
  readonly id: string;
  readonly name: string;
  readonly templateId: CanvasTemplateId;
  readonly createdAt: string;
  readonly updatedAt: string;
}

interface CanvasBoardStoreState {
  readonly boardsByScope: Readonly<Record<string, ReadonlyArray<CanvasBoardMeta>>>;
  readonly activeBoardIdByScope: Readonly<Record<string, string>>;
  ensureScope: (scopeKey: string, defaultName?: string) => CanvasBoardMeta;
  selectBoard: (scopeKey: string, boardId: string) => void;
  createBoard: (
    scopeKey: string,
    input?: { readonly name?: string; readonly templateId?: CanvasTemplateId },
  ) => CanvasBoardMeta;
  renameBoard: (scopeKey: string, boardId: string, name: string) => void;
  duplicateBoard: (
    scopeKey: string,
    boardId: string,
    liveScene?: PersistedCanvasScene | null,
    copyName?: string,
  ) => Promise<CanvasBoardMeta | null>;
  deleteBoard: (scopeKey: string, boardId: string, replacementName?: string) => void;
  touchBoard: (scopeKey: string, boardId: string, templateId?: CanvasTemplateId) => void;
}

function makeBoardMeta(name: string, templateId: CanvasTemplateId = "blank"): CanvasBoardMeta {
  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    name,
    templateId,
    createdAt: now,
    updatedAt: now,
  };
}

function sceneStorageKey(scopeKey: string, boardId: string): string {
  return `${scopeKey}::${boardId}`;
}

function localStorageSceneKey(scopeKey: string, boardId: string): string {
  return `${CANVAS_SCENE_LS_PREFIX}${scopeKey}.${boardId}`;
}

const canvasBoardBaseStorage =
  typeof localStorage !== "undefined" ? localStorage : createMemoryStorage();

let sceneDbPromise: Promise<IDBDatabase | null> | null = null;

function openSceneDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  if (sceneDbPromise) {
    return sceneDbPromise;
  }
  sceneDbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = indexedDB.open(CANVAS_SCENE_IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(CANVAS_SCENE_IDB_STORE)) {
          db.createObjectStore(CANVAS_SCENE_IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return sceneDbPromise;
}

function readSceneFromLocalStorage(scopeKey: string, boardId: string): PersistedCanvasScene | null {
  try {
    const raw = canvasBoardBaseStorage.getItem(localStorageSceneKey(scopeKey, boardId));
    if (typeof raw !== "string") return null;
    return parseImportedExcalidrawJson(raw);
  } catch {
    return null;
  }
}

function writeSceneToLocalStorage(
  scopeKey: string,
  boardId: string,
  scene: PersistedCanvasScene,
): void {
  try {
    const serialized = JSON.stringify(scene);
    // Keep localStorage fallback bounded so large pasted images never exhaust web storage quota.
    if (serialized.length > 1_500_000) return;
    canvasBoardBaseStorage.setItem(localStorageSceneKey(scopeKey, boardId), serialized);
  } catch {
    // Ignore storage quota or privacy-mode write errors.
  }
}

function removeSceneFromLocalStorage(scopeKey: string, boardId: string): void {
  try {
    canvasBoardBaseStorage.removeItem(localStorageSceneKey(scopeKey, boardId));
  } catch {
    // Ignore storage removal errors.
  }
}

async function loadCanvasScene(
  scopeKey: string,
  boardId: string,
): Promise<PersistedCanvasScene | null> {
  const db = await openSceneDb();
  if (db) {
    const fromIdb = await new Promise<PersistedCanvasScene | null>((resolve) => {
      try {
        const tx = db.transaction(CANVAS_SCENE_IDB_STORE, "readonly");
        const request = tx
          .objectStore(CANVAS_SCENE_IDB_STORE)
          .get(sceneStorageKey(scopeKey, boardId));
        request.onsuccess = () => {
          const result: unknown = request.result;
          resolve(normalizeScenePayload(result));
        };
        request.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (fromIdb) return fromIdb;
  }
  return readSceneFromLocalStorage(scopeKey, boardId);
}

export async function saveCanvasScene(
  scopeKey: string,
  boardId: string,
  scene: PersistedCanvasScene,
): Promise<void> {
  const payload: PersistedCanvasScene = {
    elements: scene.elements,
    appState: {
      viewBackgroundColor: scene.appState.viewBackgroundColor ?? CORA_CANVAS_DEFAULT_BG,
      gridModeEnabled: scene.appState.gridModeEnabled ?? false,
    },
    files: scene.files,
  };
  const db = await openSceneDb();
  if (db) {
    const wroteIdb = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(CANVAS_SCENE_IDB_STORE, "readwrite");
        tx.objectStore(CANVAS_SCENE_IDB_STORE).put(payload, sceneStorageKey(scopeKey, boardId));
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
    if (wroteIdb) {
      writeSceneToLocalStorage(scopeKey, boardId, payload);
      return;
    }
  }
  writeSceneToLocalStorage(scopeKey, boardId, payload);
}

async function deleteCanvasScene(scopeKey: string, boardId: string): Promise<void> {
  removeSceneFromLocalStorage(scopeKey, boardId);
  const db = await openSceneDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(CANVAS_SCENE_IDB_STORE, "readwrite");
      tx.objectStore(CANVAS_SCENE_IDB_STORE).delete(sceneStorageKey(scopeKey, boardId));
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadBoardInitialData(
  scopeKey: string,
  boardId: string,
): Promise<CanvasInitialDataState | null> {
  const saved = await loadCanvasScene(scopeKey, boardId);
  if (!saved) {
    return {
      elements: [],
      appState: {
        viewBackgroundColor: CORA_CANVAS_DEFAULT_BG,
      },
    };
  }
  return {
    elements: saved.elements,
    appState: {
      viewBackgroundColor: saved.appState.viewBackgroundColor ?? CORA_CANVAS_DEFAULT_BG,
      ...(saved.appState.gridModeEnabled !== undefined
        ? { gridModeEnabled: saved.appState.gridModeEnabled }
        : {}),
    },
    files: saved.files,
    scrollToContent: saved.elements.length > 0,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidSceneElement(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.type === "string" &&
    value.type.length > 0
  );
}

function normalizeScenePayload(value: unknown): PersistedCanvasScene | null {
  if (!isRecord(value)) return null;
  if (!Array.isArray(value.elements)) return null;
  if (!value.elements.every(isValidSceneElement)) return null;
  if (value.files !== undefined && !isRecord(value.files)) return null;

  const rawAppState = isRecord(value.appState) ? value.appState : {};
  const appState: PersistedCanvasAppState = {
    viewBackgroundColor:
      typeof rawAppState.viewBackgroundColor === "string"
        ? rawAppState.viewBackgroundColor
        : CORA_CANVAS_DEFAULT_BG,
    ...(typeof rawAppState.gridModeEnabled === "boolean"
      ? { gridModeEnabled: rawAppState.gridModeEnabled }
      : {}),
  };
  const files: CanvasBinaryFiles = isRecord(value.files) ? (value.files as CanvasBinaryFiles) : {};

  return {
    elements: value.elements as CanvasElements,
    appState,
    files,
  };
}

export function parseImportedExcalidrawJson(rawText: string): PersistedCanvasScene | null {
  try {
    const parsed: unknown = JSON.parse(rawText);
    return normalizeScenePayload(parsed);
  } catch {
    return null;
  }
}

function sanitizeFileSlug(name: string): string {
  const normalized = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || "cora-board";
}

export function exportBoardToExcalidrawJson(api: CanvasExcalidrawAPI, boardName: string): boolean {
  try {
    const json = serializeAsJSON(
      api.getSceneElements(),
      api.getAppState(),
      api.getFiles(),
      "local",
    );
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${sanitizeFileSlug(boardName)}.excalidraw`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export const useCanvasBoardStore = create<CanvasBoardStoreState>()(
  persist(
    (set, get) => ({
      boardsByScope: {},
      activeBoardIdByScope: {},

      ensureScope: (scopeKey, defaultName) => {
        const existing = get().boardsByScope[scopeKey];
        const activeId = get().activeBoardIdByScope[scopeKey];
        if (existing && existing.length > 0) {
          const matched = existing.find((board) => board.id === activeId) ?? existing[0]!;
          if (activeId !== matched.id) {
            set((state) => ({
              activeBoardIdByScope: { ...state.activeBoardIdByScope, [scopeKey]: matched.id },
            }));
          }
          return matched;
        }
        const created = makeBoardMeta(defaultName?.trim() || DEFAULT_BOARD_NAME, "blank");
        set((state) => ({
          boardsByScope: { ...state.boardsByScope, [scopeKey]: [created] },
          activeBoardIdByScope: { ...state.activeBoardIdByScope, [scopeKey]: created.id },
        }));
        return created;
      },

      selectBoard: (scopeKey, boardId) => {
        const existing = get().boardsByScope[scopeKey];
        if (!existing?.some((board) => board.id === boardId)) return;
        set((state) => ({
          activeBoardIdByScope: { ...state.activeBoardIdByScope, [scopeKey]: boardId },
        }));
      },

      createBoard: (scopeKey, input) => {
        const existing = get().boardsByScope[scopeKey] ?? [];
        const trimmedName = input?.name?.trim();
        const fallbackName =
          existing.length === 0 ? DEFAULT_BOARD_NAME : `Quadro ${existing.length + 1}`;
        const created = makeBoardMeta(trimmedName || fallbackName, input?.templateId ?? "blank");
        set((state) => ({
          boardsByScope: { ...state.boardsByScope, [scopeKey]: [...existing, created] },
          activeBoardIdByScope: { ...state.activeBoardIdByScope, [scopeKey]: created.id },
        }));
        return created;
      },

      renameBoard: (scopeKey, boardId, name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const existing = get().boardsByScope[scopeKey];
        if (!existing) return;
        const now = new Date().toISOString();
        set((state) => ({
          boardsByScope: {
            ...state.boardsByScope,
            [scopeKey]: existing.map((board) =>
              board.id === boardId ? { ...board, name: trimmed, updatedAt: now } : board,
            ),
          },
        }));
      },

      duplicateBoard: async (scopeKey, boardId, liveScene, copyName) => {
        const source = get().boardsByScope[scopeKey]?.find((board) => board.id === boardId);
        if (!source) return null;
        const copy = makeBoardMeta(copyName?.trim() || `${source.name} (cópia)`, source.templateId);
        const sceneToCopy = liveScene ?? (await loadCanvasScene(scopeKey, source.id));
        if (sceneToCopy) {
          await saveCanvasScene(scopeKey, copy.id, sceneToCopy);
        }
        set((state) => {
          const currentBoards = state.boardsByScope[scopeKey] ?? [];
          return {
            boardsByScope: { ...state.boardsByScope, [scopeKey]: [...currentBoards, copy] },
            activeBoardIdByScope: { ...state.activeBoardIdByScope, [scopeKey]: copy.id },
          };
        });
        return copy;
      },

      deleteBoard: (scopeKey, boardId, replacementName) => {
        const existing = get().boardsByScope[scopeKey] ?? [];
        const remaining = existing.filter((board) => board.id !== boardId);
        void deleteCanvasScene(scopeKey, boardId);
        if (remaining.length === 0) {
          const replacement = makeBoardMeta(replacementName?.trim() || DEFAULT_BOARD_NAME, "blank");
          set((state) => ({
            boardsByScope: { ...state.boardsByScope, [scopeKey]: [replacement] },
            activeBoardIdByScope: { ...state.activeBoardIdByScope, [scopeKey]: replacement.id },
          }));
          return;
        }
        const currentActive = get().activeBoardIdByScope[scopeKey];
        const nextActive: string =
          currentActive &&
          currentActive !== boardId &&
          remaining.some((board) => board.id === currentActive)
            ? currentActive
            : remaining[0]!.id;
        set((state) => ({
          boardsByScope: { ...state.boardsByScope, [scopeKey]: remaining },
          activeBoardIdByScope: { ...state.activeBoardIdByScope, [scopeKey]: nextActive },
        }));
      },

      touchBoard: (scopeKey, boardId, templateId) => {
        const existing = get().boardsByScope[scopeKey];
        if (!existing) return;
        const now = new Date().toISOString();
        set((state) => ({
          boardsByScope: {
            ...state.boardsByScope,
            [scopeKey]: existing.map((board) =>
              board.id === boardId
                ? { ...board, ...(templateId ? { templateId } : {}), updatedAt: now }
                : board,
            ),
          },
        }));
      },
    }),
    {
      name: CANVAS_BOARDS_STORAGE_KEY,
      storage: createJSONStorage(() => canvasBoardBaseStorage),
    },
  ),
);
