import { ViroARTrackingTargets } from "@reactvision/react-viro";

/** Nombre del marcador registrado en ARCore (Augmented Images). */
export const FURNITURE_MARKER = "furnitureMarker";

/**
 * Ancho real del marcador impreso, en metros. ARCore lo usa para calcular la
 * escala y la distancia: si se imprime a otro tamaño, el objeto se verá más
 * grande o más pequeño de lo real. Generado con `scripts/generate-marker.py`.
 */
const MARKER_PHYSICAL_WIDTH_M = 0.15;

ViroARTrackingTargets.createTargets({
  [FURNITURE_MARKER]: {
    source: require("@/assets/markers/marker.png"),
    orientation: "Up",
    physicalWidth: MARKER_PHYSICAL_WIDTH_M,
  },
});
