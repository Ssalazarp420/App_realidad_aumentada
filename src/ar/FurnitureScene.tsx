import {
  ViroAmbientLight,
  type ViroAnchor,
  ViroARImageMarker,
  ViroARScene,
  ViroBox,
  type ViroCameraARHitTest,
  ViroDirectionalLight,
  ViroMaterials,
  ViroNode,
  ViroQuad,
  ViroTrackingStateConstants,
} from "@reactvision/react-viro";
import { useRef } from "react";

import { FURNITURE_MARKER } from "@/ar/markers";
import { LOCAL_CATALOG } from "@/data/catalog.local";
import { useAppStore } from "@/state/useAppStore";
import type { Vec3 } from "@/types";

const CUBE_SIZE_M = 0.1;
const RETICLE_SIZE_M = 0.18;
/** Cada cuánto se actualiza la retícula, para no re-renderizar en cada frame. */
const RETICLE_INTERVAL_MS = 66;
/** Solo se aceptan superficies reales detectadas por ARCore. */
const SURFACE_HITS = new Set(["ExistingPlaneUsingExtent", "ExistingPlane"]);

ViroMaterials.createMaterials({
  reticle: {
    diffuseTexture: require("@/assets/images/reticle.png"),
    lightingModel: "Constant",
    blendMode: "Alpha",
  },
  // Un material por mueble, hasta tener los modelos 3D (Fase 4).
  ...Object.fromEntries(
    LOCAL_CATALOG.map((item) => [
      `item_${item.id}`,
      { diffuseColor: item.color, lightingModel: "PBR", roughness: 0.5 },
    ])
  ),
});

const TRACKING_NAMES: Record<number, string> = { 1: "UNAVAILABLE", 2: "LIMITED", 3: "NORMAL" };

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * Escena principal. En modo `placing` una retícula sigue el punto del piso
 * que está bajo el centro de la pantalla; el botón "Colocar" deja el objeto
 * ahí, en coordenadas de mundo. También se puede colocar con el marcador.
 */
export function FurnitureScene() {
  const placing = useAppStore((s) => s.mode === "placing");
  const placedObjects = useAppStore((s) => s.placedObjects);
  const reticlePosition = useAppStore((s) => s.reticlePosition);
  const setReticlePosition = useAppStore((s) => s.setReticlePosition);
  const setTrackingReady = useAppStore((s) => s.setTrackingReady);
  const placeSelectedItem = useAppStore((s) => s.placeSelectedItem);

  const lastReticleUpdate = useRef(0);

  const onCameraHitTest = ({ hitTestResults }: ViroCameraARHitTest) => {
    const now = Date.now();
    if (now - lastReticleUpdate.current < RETICLE_INTERVAL_MS) return;
    lastReticleUpdate.current = now;

    const hit = hitTestResults.find((r) => SURFACE_HITS.has(r.type));
    const current = useAppStore.getState().reticlePosition;
    if (!hit) {
      if (current) setReticlePosition(null);
      return;
    }
    const position = hit.transform.position as Vec3;
    if (!current || distance(current, position) > 0.005) setReticlePosition(position);
  };

  const onMarker = (anchor: ViroAnchor) => {
    if (useAppStore.getState().mode !== "placing") return;
    placeSelectedItem(anchor.position, anchor.rotation);
  };

  return (
    <ViroARScene
      anchorDetectionTypes={["PlanesHorizontal"]}
      displayPointCloud={placing && !reticlePosition ? { maxPoints: 200 } : undefined}
      onCameraARHitTest={placing ? onCameraHitTest : undefined}
      onTrackingUpdated={(state, reason) => {
        if (__DEV__) console.log(`[AR] tracking ${TRACKING_NAMES[state] ?? state} (reason ${reason})`);
        setTrackingReady(state === ViroTrackingStateConstants.TRACKING_NORMAL);
      }}
    >
      <ViroAmbientLight color="#ffffff" intensity={300} />
      <ViroDirectionalLight color="#ffffff" direction={[0, -1, -0.5]} />

      {placing && reticlePosition ? (
        <ViroQuad
          position={reticlePosition}
          rotation={[-90, 0, 0]}
          width={RETICLE_SIZE_M}
          height={RETICLE_SIZE_M}
          materials={["reticle"]}
        />
      ) : null}

      {placedObjects.map((obj) => (
        <ViroNode key={obj.id} position={obj.position} rotation={obj.rotation}>
          <ViroBox
            position={[0, CUBE_SIZE_M / 2, 0]}
            scale={[CUBE_SIZE_M, CUBE_SIZE_M, CUBE_SIZE_M]}
            materials={[`item_${obj.itemId}`]}
          />
        </ViroNode>
      ))}

      <ViroARImageMarker
        target={FURNITURE_MARKER}
        onAnchorFound={onMarker}
        onAnchorUpdated={onMarker}
      />
    </ViroARScene>
  );
}
