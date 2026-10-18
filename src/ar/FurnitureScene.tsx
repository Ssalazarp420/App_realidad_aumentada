import {
  ViroAmbientLight,
  type ViroAnchor,
  ViroARImageMarker,
  ViroARPlaneSelector,
  ViroARScene,
  ViroBox,
  ViroDirectionalLight,
  ViroMaterials,
  ViroNode,
  ViroTrackingStateConstants,
} from "@reactvision/react-viro";
import { useEffect, useRef } from "react";

import { FURNITURE_MARKER } from "@/ar/markers";
import { LOCAL_CATALOG } from "@/data/catalog.local";
import { useAppStore } from "@/state/useAppStore";

const CUBE_SIZE_M = 0.1;

// Un material por mueble, hasta tener los modelos 3D (Fase 4).
ViroMaterials.createMaterials({
  plane_overlay: {
    diffuseColor: "rgba(32,138,239,0.35)",
    lightingModel: "Constant",
  },
  ...Object.fromEntries(
    LOCAL_CATALOG.map((item) => [
      `item_${item.id}`,
      { diffuseColor: item.color, lightingModel: "PBR", roughness: 0.5 },
    ])
  ),
});

/** Objeto provisional (cubo del color del mueble) apoyado en su origen. */
function PlacedCube({ itemId }: { itemId: string }) {
  return (
    <ViroBox
      position={[0, CUBE_SIZE_M / 2, 0]}
      scale={[CUBE_SIZE_M, CUBE_SIZE_M, CUBE_SIZE_M]}
      materials={[`item_${itemId}`]}
    />
  );
}

/**
 * Escena principal. Un objeto se coloca de dos formas:
 * - Tocando una superficie detectada: queda anclado al plano de ARCore en el
 *   punto tocado (ViroARPlaneSelector).
 * - Apuntando al marcador de imagen: se copia su pose una sola vez y el objeto
 *   queda fijo en el mundo, aunque el marcador salga de la vista.
 */
export function FurnitureScene() {
  const mode = useAppStore((s) => s.mode);
  const placedItemId = useAppStore((s) => s.placedItemId);
  const placement = useAppStore((s) => s.placement);
  const planesFound = useAppStore((s) => s.planesFound);
  const setTrackingReady = useAppStore((s) => s.setTrackingReady);
  const setPlanesFound = useAppStore((s) => s.setPlanesFound);
  const placeSelectedItem = useAppStore((s) => s.placeSelectedItem);

  const selectorRef = useRef<ViroARPlaneSelector>(null);

  const placing = mode === "placing";

  // Al elegir un mueble nuevo se libera el plano seleccionado antes.
  useEffect(() => {
    if (placing) selectorRef.current?.reset();
  }, [placing]);

  const onMarker = (anchor: ViroAnchor) => {
    if (useAppStore.getState().mode !== "placing") return;
    placeSelectedItem({ kind: "marker", position: anchor.position, rotation: anchor.rotation });
  };

  return (
    <ViroARScene
      anchorDetectionTypes={["PlanesHorizontal"]}
      displayPointCloud={planesFound ? undefined : { maxPoints: 200 }}
      onTrackingUpdated={(state) =>
        setTrackingReady(state === ViroTrackingStateConstants.TRACKING_NORMAL)
      }
      onAnchorFound={(anchor) => {
        if (anchor.type === "plane") setPlanesFound(true);
        selectorRef.current?.handleAnchorFound(anchor);
      }}
      onAnchorUpdated={(anchor) => selectorRef.current?.handleAnchorUpdated(anchor)}
      onAnchorRemoved={(anchor?: ViroAnchor) =>
        anchor && selectorRef.current?.handleAnchorRemoved(anchor)
      }
    >
      <ViroAmbientLight color="#ffffff" intensity={300} />
      <ViroDirectionalLight color="#ffffff" direction={[0, -1, -0.5]} />

      <ViroARPlaneSelector
        ref={selectorRef}
        alignment="HorizontalUpward"
        material="plane_overlay"
        disableClickSelection={!placing}
        onPlaneSelected={() => placeSelectedItem({ kind: "plane" })}
      >
        {placement?.kind === "plane" && placedItemId ? <PlacedCube itemId={placedItemId} /> : null}
      </ViroARPlaneSelector>

      <ViroARImageMarker
        target={FURNITURE_MARKER}
        onAnchorFound={onMarker}
        onAnchorUpdated={onMarker}
      />

      {placement?.kind === "marker" && placedItemId ? (
        <ViroNode position={placement.position} rotation={placement.rotation}>
          <PlacedCube itemId={placedItemId} />
        </ViroNode>
      ) : null}
    </ViroARScene>
  );
}
