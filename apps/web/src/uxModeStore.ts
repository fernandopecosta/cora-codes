import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "./lib/storage";

export type UxMode = "simple" | "advanced";

const UX_MODE_STORAGE_KEY = "cora.ux-mode.v1";

interface UxModeStoreState {
  readonly mode: UxMode;
  readonly setMode: (mode: UxMode) => void;
  readonly toggleMode: () => void;
}

export const useUxModeStore = create<UxModeStoreState>()(
  persist(
    (set) => ({
      mode: "simple",
      setMode: (mode) => set({ mode }),
      toggleMode: () =>
        set((state) => ({
          mode: state.mode === "simple" ? "advanced" : "simple",
        })),
    }),
    {
      name: UX_MODE_STORAGE_KEY,
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: (state) => ({ mode: state.mode }),
    },
  ),
);

export function useUxMode(): UxMode {
  return useUxModeStore((state) => state.mode);
}

export function useIsSimpleMode(): boolean {
  return useUxModeStore((state) => state.mode === "simple");
}

export function toggleUxMode(): void {
  useUxModeStore.getState().toggleMode();
}
