import { create } from "zustand";

import type { AppMode, ARCenter, PlacedObject, Vec3 } from "@/types";

type AppState = {
  mode: AppMode;
  /** Item del inventario elegido para colocar (modo `placing`). */
  selectedItemId: string | null;
  /** Centro anclado; hasta fijarlo no se pueden colocar muebles. */
  center: ARCenter | null;
  /** Objetos ya colocados en la escena, relativos al centro. */
  placedObjects: PlacedObject[];
  /** Punto del piso bajo el centro de la pantalla, o null si no hay superficie. */
  reticlePosition: Vec3 | null;
  /** ARCore tiene tracking normal (ya entiende el entorno). */
  trackingReady: boolean;

  openInventory: () => void;
  closeInventory: () => void;
  /** Elegir un item del inventario pasa a modo `placing`. */
  selectItem: (itemId: string) => void;
  /** Fija el centro anclado. */
  setCenter: (center: ARCenter) => void;
  /** ARCore corrigió la pose del ancla del centro. */
  updateCenterPosition: (position: Vec3) => void;
  /** Quita el centro y, con él, los objetos colocados. */
  resetCenter: () => void;
  /** Coloca el item elegido en la pose de mundo dada y vuelve al menú. */
  placeSelectedItem: (position: Vec3, rotation?: Vec3) => void;
  /** Elimina el último objeto colocado (la selección llega en la Fase 6). */
  removeLastObject: () => void;
  /** Vuelve a `menu` desde cualquier modo y limpia la selección. */
  backToMenu: () => void;
  setReticlePosition: (position: Vec3 | null) => void;
  setTrackingReady: (ready: boolean) => void;
  /** Estado inicial al entrar a la pantalla AR. */
  resetSession: () => void;
};

let nextId = 1;

const fmt = (v: Vec3) => v.map((n) => n.toFixed(2)).join(", ");

/** Estado global de la pantalla AR; reemplaza al GameManager del curso. */
export const useAppStore = create<AppState>()((set) => ({
  mode: "menu",
  selectedItemId: null,
  center: null,
  placedObjects: [],
  reticlePosition: null,
  trackingReady: false,

  openInventory: () => set({ mode: "inventory" }),
  closeInventory: () => set({ mode: "menu" }),
  selectItem: (itemId) => set({ mode: "placing", selectedItemId: itemId, reticlePosition: null }),
  setCenter: (center) => {
    if (__DEV__) console.log(`[AR] centro fijado (ancla ${center.anchorId ?? "ninguna"}) en ${fmt(center.position)}`);
    set({ center, reticlePosition: null });
  },
  updateCenterPosition: (position) =>
    set((s) => (s.center ? { center: { ...s.center, position } } : {})),
  resetCenter: () => set({ mode: "menu", selectedItemId: null, center: null, placedObjects: [] }),
  placeSelectedItem: (worldPosition, rotation = [0, 0, 0]) => {
    if (__DEV__) console.log(`[AR] colocar en ${fmt(worldPosition)}`);
    set((s) => {
      if (!s.selectedItemId || !s.center) return {};
      // Se guarda relativo al centro para que siga sus correcciones.
      const c = s.center.position;
      const position: Vec3 = [
        worldPosition[0] - c[0],
        worldPosition[1] - c[1],
        worldPosition[2] - c[2],
      ];
      return {
        mode: "menu",
        selectedItemId: null,
        reticlePosition: null,
        placedObjects: [
          ...s.placedObjects,
          { id: String(nextId++), itemId: s.selectedItemId, position, rotation },
        ],
      };
    });
  },
  removeLastObject: () => set((s) => ({ placedObjects: s.placedObjects.slice(0, -1) })),
  backToMenu: () => set({ mode: "menu", selectedItemId: null, reticlePosition: null }),
  setReticlePosition: (reticlePosition) => set({ reticlePosition }),
  setTrackingReady: (trackingReady) => set({ trackingReady }),
  resetSession: () => {
    if (__DEV__) console.log("[AR] reinicio de sesión (se borran los objetos)");
    set({
      mode: "menu",
      selectedItemId: null,
      center: null,
      placedObjects: [],
      reticlePosition: null,
      trackingReady: false,
    });
  },
}));
