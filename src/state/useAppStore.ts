import { create } from "zustand";

import type { AppMode, ARCenter, PlacedObject, Vec3 } from "@/types";

type AppState = {
  mode: AppMode;
  /** Centro anclado; hasta fijarlo no se pueden colocar muebles. */
  center: ARCenter | null;
  /** El mueble colocado sobre el centro. Solo hay uno: elegir otro lo reemplaza. */
  placedObject: PlacedObject | null;
  /** Punto del piso bajo el centro de la pantalla, o null si no hay superficie. */
  reticlePosition: Vec3 | null;
  /** ARCore tiene tracking normal (ya entiende el entorno). */
  trackingReady: boolean;

  openInventory: () => void;
  closeInventory: () => void;
  /**
   * Pone el item elegido sobre el centro (como en Halo AR) y cierra el
   * inventario. Si ya había un mueble, lo reemplaza.
   */
  selectItem: (itemId: string) => void;
  /** Fija el centro anclado. */
  setCenter: (center: ARCenter) => void;
  /** ARCore corrigió la pose del ancla del centro. */
  updateCenterPosition: (position: Vec3) => void;
  /** Quita el centro y, con él, el mueble colocado. */
  resetCenter: () => void;
  /** Quita el mueble colocado. */
  removeObject: () => void;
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
  center: null,
  placedObject: null,
  reticlePosition: null,
  trackingReady: false,

  openInventory: () => set({ mode: "inventory" }),
  closeInventory: () => set({ mode: "menu" }),
  selectItem: (itemId) =>
    set((s) =>
      s.center
        ? {
            mode: "menu",
            placedObject: { id: String(nextId++), itemId, position: [0, 0, 0], rotation: [0, 0, 0] },
          }
        : {}
    ),
  setCenter: (center) => {
    if (__DEV__) console.log(`[AR] centro fijado (ancla ${center.anchorId ?? "ninguna"}) en ${fmt(center.position)}`);
    set({ center, reticlePosition: null });
  },
  updateCenterPosition: (position) =>
    set((s) => (s.center ? { center: { ...s.center, position } } : {})),
  resetCenter: () => set({ mode: "menu", center: null, placedObject: null }),
  removeObject: () => set({ placedObject: null }),
  setReticlePosition: (reticlePosition) => set({ reticlePosition }),
  setTrackingReady: (trackingReady) => set({ trackingReady }),
  resetSession: () => {
    if (__DEV__) console.log("[AR] reinicio de sesión (se borra el mueble)");
    set({
      mode: "menu",
      center: null,
      placedObject: null,
      reticlePosition: null,
      trackingReady: false,
    });
  },
}));
