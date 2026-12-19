import type { ComponentProps } from "react";
import type { Excalidraw, convertToExcalidrawElements } from "@excalidraw/excalidraw";

type CanvasExcalidrawProps = ComponentProps<typeof Excalidraw>;
export type CanvasExcalidrawAPI = Parameters<
  NonNullable<CanvasExcalidrawProps["excalidrawAPI"]>
>[0];
type CanvasOnChange = NonNullable<CanvasExcalidrawProps["onChange"]>;
export type CanvasElements = Parameters<CanvasOnChange>[0];
export type CanvasElement = CanvasElements[number];
export type CanvasAppState = Parameters<CanvasOnChange>[1];
export type CanvasBinaryFiles = Parameters<CanvasOnChange>[2];
export type CanvasUIOptions = NonNullable<CanvasExcalidrawProps["UIOptions"]>;
type CanvasInitialData = CanvasExcalidrawProps["initialData"];
export type CanvasInitialDataState = Exclude<
  Awaited<CanvasInitialData>,
  ((...args: never[]) => unknown) | null | undefined
>;
export type CanvasElementSkeleton = NonNullable<
  Parameters<typeof convertToExcalidrawElements>[0]
>[number];

export interface PersistedCanvasAppState {
  readonly viewBackgroundColor?: string | undefined;
  readonly gridModeEnabled?: boolean | undefined;
}

export interface PersistedCanvasScene {
  readonly elements: CanvasElements;
  readonly appState: PersistedCanvasAppState;
  readonly files: CanvasBinaryFiles;
}

// Excalidraw inverts viewBackgroundColor in dark mode via its canvas theme filter, so
// storing Cora's Ethereal parchment renders #FAF6EE in light mode and warm twilight umber in dark mode.
export const CORA_CANVAS_DEFAULT_BG = "#FAF6EE";
