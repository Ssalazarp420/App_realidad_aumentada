import { create } from "zustand";

import type { AppMode, Placement } from "@/types";

type AppState = {
  mode: AppMode;
  /** Item del inventario elegido para colocar (modo `placing`). */
  selectedItemId: string | null;
  /** Item ya colocado en la escena (por ahora uno solo; varios en la Fase 5). */
  placedItemId: string | null;
  /** Dónde quedó colocado el item. */
  placement: Placement | null;
  /** ARCore tiene tracking normal (ya entiende el entorno). */
  trackingReady: boolean;
  /** ARCore ya detectó al menos una superficie horizontal. */
  planesFound: boolean;

  openInventory: () => void;
  closeInventory: () => void;
  /** Elegir un item del inventario pasa a modo `placing`. */
  selectItem: (itemId: string) => void;
  /** Fija el item elegido en la escena y vuelve al menú. */
  placeSelectedItem: (placement: Placement) => void;
  /** Vuelve a `menu` desde cualquier modo y limpia la selección. */
  backToMenu: () => void;
  setTrackingReady: (ready: boolean) => void;
  setPlanesFound: (found: boolean) => void;
  /** Estado inicial al entrar a la pantalla AR. */
  resetSession: () => void;
};

/** Estado global de la pantalla AR; reemplaza al GameManager del curso. */
export const useAppStore = create<AppState>()((set) => ({
  mode: "menu",
  selectedItemId: null,
  placedItemId: null,
  placement: null,
  trackingReady: false,
  planesFound: false,

  openInventory: () => set({ mode: "inventory" }),
  closeInventory: () => set({ mode: "menu" }),
  selectItem: (itemId) =>
    set({ mode: "placing", selectedItemId: itemId, placedItemId: null, placement: null }),
  placeSelectedItem: (placement) =>
    set((s) => ({
      mode: "menu",
      placedItemId: s.selectedItemId,
      placement,
      selectedItemId: null,
    })),
  backToMenu: () => set({ mode: "menu", selectedItemId: null }),
  setTrackingReady: (trackingReady) => set({ trackingReady }),
  setPlanesFound: (planesFound) => set({ planesFound }),
  resetSession: () =>
    set({
      mode: "menu",
      selectedItemId: null,
      placedItemId: null,
      placement: null,
      trackingReady: false,
      planesFound: false,
    }),
}));
