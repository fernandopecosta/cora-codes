import { exportToBlob } from "@excalidraw/excalidraw";
import type { ScopedProjectRef } from "@t3tools/contracts";
import { getLocale } from "gt-react";

import {
  useComposerDraftStore,
  type ComposerImageAttachment,
  type DraftId,
} from "../../composerDraftStore";
import { randomUUID } from "../../lib/utils";
import { readComposerImageBytes } from "../chat/composerAttachmentFiles";
import type { CanvasElement, CanvasElements, CanvasExcalidrawAPI } from "./canvasTypes";

type CanvasSendScope = "selection" | "board";

type SendCanvasToChatResult =
  | { readonly status: "empty" }
  | { readonly status: "no-project"; readonly brief: string }
  | {
      readonly status: "sent";
      readonly scope: CanvasSendScope;
      readonly hasImage: boolean;
      readonly draftId: DraftId;
    };

interface CanvasTargetSelection {
  readonly elements: ReadonlyArray<CanvasElement>;
  readonly frameNamesById: ReadonlyMap<string, string>;
  readonly scope: CanvasSendScope;
}

interface ElementBindingLike {
  readonly elementId: string;
}

function readStringProp(element: CanvasElement, key: string): string | null {
  const value = (element as Readonly<Record<string, unknown>>)[key];
  return typeof value === "string" ? value : null;
}

function readBindingProp(element: CanvasElement, key: string): ElementBindingLike | null {
  const value = (element as Readonly<Record<string, unknown>>)[key];
  if (
    value !== null &&
    typeof value === "object" &&
    "elementId" in value &&
    typeof (value as { elementId?: unknown }).elementId === "string"
  ) {
    return { elementId: (value as { elementId: string }).elementId };
  }
  return null;
}

function normalizeMultilineLabel(raw: string): string {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(" / ");
}

function getTargetCanvasElements(
  api: CanvasExcalidrawAPI,
  preferPortuguese: boolean,
): CanvasTargetSelection {
  const activeElements = api.getSceneElements().filter((element) => !element.isDeleted);
  const frameNamesById = new Map<string, string>();
  const untitledFrame = preferPortuguese ? "Quadro sem título" : "Untitled frame";
  for (const element of activeElements) {
    if (element.type === "frame") {
      const frameName = readStringProp(element, "name")?.trim() || untitledFrame;
      frameNamesById.set(element.id, frameName);
    }
  }

  const selectedMap = api.getAppState().selectedElementIds;
  const selectedIdSet = new Set(
    Object.entries(selectedMap)
      .filter(([, isSelected]) => Boolean(isSelected))
      .map(([id]) => id),
  );

  if (selectedIdSet.size === 0) {
    return { elements: activeElements, frameNamesById, scope: "board" };
  }

  // Include bound text elements whose parent container is part of the user's selection.
  const elements = activeElements.filter((element) => {
    if (selectedIdSet.has(element.id)) return true;
    const containerId = readStringProp(element, "containerId");
    return containerId !== null && selectedIdSet.has(containerId);
  });

  if (elements.length === 0) {
    return { elements: activeElements, frameNamesById, scope: "board" };
  }

  return { elements, frameNamesById, scope: "selection" };
}

function formatElementKind(type: string, preferPortuguese: boolean): string {
  switch (type) {
    case "rectangle":
      // oxlint-disable-next-line t3code/no-untranslated-copy -- structured prompt label sent to the AI agent
      return preferPortuguese ? "Bloco" : "Block";
    case "ellipse":
      // oxlint-disable-next-line t3code/no-untranslated-copy -- structured prompt label sent to the AI agent
      return preferPortuguese ? "Nó" : "Node";
    case "diamond":
      // oxlint-disable-next-line t3code/no-untranslated-copy -- structured prompt label sent to the AI agent
      return preferPortuguese ? "Decisão" : "Decision";
    case "text":
      // oxlint-disable-next-line t3code/no-untranslated-copy -- structured prompt label sent to the AI agent
      return preferPortuguese ? "Texto" : "Text";
    case "image":
      // oxlint-disable-next-line t3code/no-untranslated-copy -- structured prompt label sent to the AI agent
      return preferPortuguese ? "Imagem" : "Image";
    default:
      // oxlint-disable-next-line t3code/no-untranslated-copy -- structured prompt label sent to the AI agent
      return preferPortuguese ? "Elemento" : "Element";
  }
}

function buildCanvasMarkdownBrief(input: {
  readonly boardName: string;
  readonly projectName: string | null;
  readonly scope: CanvasSendScope;
  readonly elements: ReadonlyArray<CanvasElement>;
  readonly frameNamesById: ReadonlyMap<string, string>;
  readonly preferPortuguese: boolean;
}): string {
  const boundTextByContainerId = new Map<string, string>();
  const frames: Array<{ readonly id: string; readonly name: string }> = [];
  const labelByElementId = new Map<string, string>();
  const untitledFrame = input.preferPortuguese ? "Quadro sem título" : "Untitled frame";

  for (const element of input.elements) {
    if (element.type === "text") {
      const text = readStringProp(element, "text")?.trim() ?? "";
      const containerId = readStringProp(element, "containerId");
      if (containerId && text.length > 0) {
        const previous = boundTextByContainerId.get(containerId);
        boundTextByContainerId.set(containerId, previous ? `${previous}\n${text}` : text);
      } else if (text.length > 0) {
        labelByElementId.set(element.id, normalizeMultilineLabel(text));
      }
    } else if (element.type === "frame") {
      const frameName =
        readStringProp(element, "name")?.trim() ||
        input.frameNamesById.get(element.id) ||
        untitledFrame;
      frames.push({ id: element.id, name: frameName });
      labelByElementId.set(element.id, frameName);
    }
  }

  const contentItemsByFrameId = new Map<string | null, string[]>();
  const addItem = (frameId: string | null, line: string) => {
    const existing = contentItemsByFrameId.get(frameId);
    if (existing) existing.push(line);
    else contentItemsByFrameId.set(frameId, [line]);
  };

  for (const element of input.elements) {
    if (element.type === "frame" || element.type === "arrow" || element.type === "line") {
      continue;
    }
    const containerId = readStringProp(element, "containerId");
    if (element.type === "text" && containerId !== null) {
      continue;
    }
    const frameId = readStringProp(element, "frameId");
    const boundText = boundTextByContainerId.get(element.id);
    const ownText = element.type === "text" ? (readStringProp(element, "text") ?? "") : "";
    const text = normalizeMultilineLabel(boundText ?? ownText);
    if (!text) continue;
    labelByElementId.set(element.id, text);
    addItem(frameId, `- **${formatElementKind(element.type, input.preferPortuguese)}:** ${text}`);
  }

  const connections: string[] = [];
  for (const element of input.elements) {
    if (element.type !== "arrow" && element.type !== "line") continue;
    const startBinding = readBindingProp(element, "startBinding");
    const endBinding = readBindingProp(element, "endBinding");
    const arrowLabel = boundTextByContainerId.get(element.id);
    const normalizedLabel = arrowLabel ? normalizeMultilineLabel(arrowLabel) : "";
    const startText = startBinding ? labelByElementId.get(startBinding.elementId) : null;
    const endText = endBinding ? labelByElementId.get(endBinding.elementId) : null;

    if (startText && endText) {
      connections.push(
        normalizedLabel
          ? `- ${startText} -> ${endText} (${normalizedLabel})`
          : `- ${startText} -> ${endText}`,
      );
    } else if (normalizedLabel) {
      connections.push(
        input.preferPortuguese ? `- Fluxo: ${normalizedLabel}` : `- Flow: ${normalizedLabel}`,
      );
    }
  }

  const scopeLabel = input.preferPortuguese
    ? input.scope === "selection"
      ? "Seleção atual"
      : "Quadro completo"
    : input.scope === "selection"
      ? "Current selection"
      : "Full board";
  const lines: string[] = [
    input.preferPortuguese
      ? `## Contexto do Quadro Infinito: ${input.boardName}`
      : `## Infinite Canvas Context: ${input.boardName}`,
    input.projectName
      ? input.preferPortuguese
        ? `Projeto: ${input.projectName} | Escopo: ${scopeLabel}`
        : `Project: ${input.projectName} | Scope: ${scopeLabel}`
      : input.preferPortuguese
        ? `Escopo: ${scopeLabel}`
        : `Scope: ${scopeLabel}`,
    "",
  ];

  for (const frame of frames) {
    const items = contentItemsByFrameId.get(frame.id);
    if (!items || items.length === 0) continue;
    lines.push(`### ${frame.name}`);
    lines.push(...items);
    lines.push("");
    contentItemsByFrameId.delete(frame.id);
  }

  // Emit items whose enclosing frame was not part of the selection, preserving its frame title when known.
  const remainingUnframed: string[] = [];
  for (const [frameId, items] of contentItemsByFrameId.entries()) {
    if (items.length === 0) continue;
    const parentFrameName = frameId !== null ? input.frameNamesById.get(frameId) : undefined;
    if (parentFrameName) {
      lines.push(`### ${parentFrameName}`);
      lines.push(...items);
      lines.push("");
    } else {
      remainingUnframed.push(...items);
    }
  }

  if (remainingUnframed.length > 0) {
    lines.push(input.preferPortuguese ? "### Elementos do quadro" : "### Board elements");
    lines.push(...remainingUnframed);
    lines.push("");
  }

  if (connections.length > 0) {
    lines.push(input.preferPortuguese ? "### Fluxos e conexões" : "### Flows and connections");
    lines.push(...connections);
    lines.push("");
  }

  lines.push(
    input.preferPortuguese
      ? "Use o snapshot visual anexado e o resumo estruturado acima para propor ou construir a entrega solicitada (código, interface ou peça de marketing)."
      : "Use the attached visual snapshot and structured summary above to propose or build the requested deliverable (code, interface, or marketing asset).",
  );

  return lines.join("\n").trim();
}

function sanitizeImageFileName(boardName: string): string {
  const slug = boardName
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "infinite-canvas"}.png`;
}

async function captureCanvasSnapshotAttachment(
  api: CanvasExcalidrawAPI,
  elements: ReadonlyArray<CanvasElement>,
  boardName: string,
  theme: "light" | "dark",
): Promise<ComposerImageAttachment | null> {
  try {
    const appState = api.getAppState();
    const blob = await exportToBlob({
      elements: elements as CanvasElements,
      appState: {
        ...appState,
        exportBackground: true,
        exportWithDarkMode: theme === "dark",
      },
      files: api.getFiles(),
      mimeType: "image/png",
      exportPadding: 24,
    });
    const file = new File([blob], sanitizeImageFileName(boardName), {
      type: "image/png",
      lastModified: Date.now(),
    });
    await readComposerImageBytes(file);
    return {
      type: "image",
      id: randomUUID(),
      name: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      file,
      previewUrl: URL.createObjectURL(file),
    };
  } catch {
    return null;
  }
}

export async function sendCanvasToChat(input: {
  readonly api: CanvasExcalidrawAPI;
  readonly boardName: string;
  readonly projectName: string | null;
  readonly projectRef: ScopedProjectRef | null;
  readonly theme: "light" | "dark";
  readonly locale?: string;
  readonly openNewThread: (
    projectRef: ScopedProjectRef,
    options?: { readonly prompt?: string },
  ) => Promise<{ readonly draftId: DraftId } | null>;
}): Promise<SendCanvasToChatResult> {
  const activeLocale = input.locale ?? getLocale();
  const preferPortuguese = activeLocale.toLowerCase().startsWith("pt");
  const { elements, frameNamesById, scope } = getTargetCanvasElements(input.api, preferPortuguese);
  if (elements.length === 0) {
    return { status: "empty" };
  }

  const brief = buildCanvasMarkdownBrief({
    boardName: input.boardName,
    projectName: input.projectName,
    scope,
    elements,
    frameNamesById,
    preferPortuguese,
  });

  if (!input.projectRef) {
    return { status: "no-project", brief };
  }

  const attachment = await captureCanvasSnapshotAttachment(
    input.api,
    elements,
    input.boardName,
    input.theme,
  );
  const opened = await input.openNewThread(input.projectRef, { prompt: brief });
  if (!opened) {
    return { status: "no-project", brief };
  }
  const store = useComposerDraftStore.getState();
  const existingDraft = store.getComposerDraft(opened.draftId);
  const currentPrompt = existingDraft?.prompt ?? "";
  if (!currentPrompt.includes(brief)) {
    const combinedPrompt = currentPrompt.trim().length > 0 ? `${currentPrompt}\n\n${brief}` : brief;
    store.setPrompt(opened.draftId, combinedPrompt);
  }
  if (attachment) {
    store.addImages(opened.draftId, [attachment], { allowDuplicates: true });
  }

  return {
    status: "sent",
    scope,
    hasImage: attachment !== null,
    draftId: opened.draftId,
  };
}
