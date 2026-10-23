import {
  ViroAmbientLight,
  type ViroAnchor,
  ViroARImageMarker,
  ViroARPlane,
  ViroARScene,
  ViroBox,
  type ViroARHitTestResult,
  type ViroCameraARHitTest,
  ViroDirectionalLight,
  ViroMaterials,
  ViroNode,
  ViroPolygon,
  ViroQuad,
  ViroTrackingStateConstants,
} from "@reactvision/react-viro";
import { useEffect, useRef, useState } from "react";

import { FURNITURE_MARKER } from "@/ar/markers";
import { distance, worldToLocal } from "@/ar/math";
import { LOCAL_CATALOG } from "@/data/catalog.local";
import { useAppStore } from "@/state/useAppStore";
import type { Vec3 } from "@/types";

const CUBE_SIZE_M = 0.1;
const RETICLE_SIZE_M = 0.18;
const CENTER_SIZE_M = 0.3;
/** Separación entre los puntos de la "base" que marca los planos. */
const DOT_SPACING_M = 0.06;
/** Cada cuánto se actualiza la retícula, para no re-renderizar en cada frame. */
const RETICLE_INTERVAL_MS = 66;
/** Cada cuánto se redibuja el contorno de un plano mientras ARCore lo agranda. */
const PLANE_INTERVAL_MS = 250;
/** Solo se aceptan superficies reales detectadas por ARCore. */
const SURFACE_HITS = new Set(["ExistingPlaneUsingExtent", "ExistingPlane"]);
/** Distancia máxima entre la retícula y el punto donde se crea el ancla. */
const PIN_TOLERANCE_M = 0.1;

ViroMaterials.createMaterials({
  reticle: {
    diffuseTexture: require("@/assets/images/reticle.png"),
    lightingModel: "Constant",
    blendMode: "Alpha",
  },
  center: {
    diffuseTexture: require("@/assets/images/center.png"),
    lightingModel: "Constant",
    blendMode: "Alpha",
  },
  planeDots: {
    diffuseTexture: require("@/assets/images/plane-dots.png"),
    lightingModel: "Constant",
    blendMode: "Alpha",
    wrapS: "Repeat",
    wrapT: "Repeat",
    cullMode: "None",
  },
  // Marcas de comparación (solo en desarrollo), ver `CenterComparison`.
  comparePlane: {
    diffuseTexture: require("@/assets/images/reticle.png"),
    diffuseColor: "#FF9500",
    lightingModel: "Constant",
    blendMode: "Alpha",
  },
  compareWorld: {
    diffuseTexture: require("@/assets/images/reticle.png"),
    diffuseColor: "#FF3B30",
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

const fmt = (v: Vec3) => v.map((n) => n.toFixed(2)).join(", ");

/**
 * Elige el corte con una superficie real: primero los que caen dentro del
 * área detectada del plano y, si se da `near`, el más cercano a ese punto.
 */
function pickSurfaceHit(results: ViroARHitTestResult[], near?: Vec3) {
  const surface = results.filter((r) => SURFACE_HITS.has(r.type));
  const inExtent = surface.filter((r) => r.type === "ExistingPlaneUsingExtent");
  const pool = inExtent.length > 0 ? inExtent : surface;
  if (!near) return pool[0];
  let best: ViroARHitTestResult | undefined;
  for (const hit of pool) {
    const d = distance(hit.transform.position as Vec3, near);
    if (!best || d < distance(best.transform.position as Vec3, near)) best = hit;
  }
  return best;
}

/**
 * La toolbar vive fuera de la escena de Viro; la escena montada registra aquí
 * cómo fijar el centro donde está la retícula.
 */
let pinCenterHandler: (() => Promise<void>) | null = null;
export const pinCenterAtReticle = () => pinCenterHandler?.() ?? Promise.resolve();

/** El plano detectado más cercano a un punto (para la comparación en desarrollo). */
function nearestPlane(planes: Map<string, ViroAnchor>, point: Vec3) {
  let best: ViroAnchor | null = null;
  let bestScore = Infinity;
  for (const plane of planes.values()) {
    const p = plane.position;
    const score = 10 * Math.abs(p[1] - point[1]) + Math.hypot(p[0] - point[0], p[2] - point[2]);
    if (score < bestScore) {
      best = plane;
      bestScore = score;
    }
  }
  return best;
}

/** Contorno punteado de un plano, en el espacio local de su `ViroARPlane`. */
function PlaneDots({ plane }: { plane: ViroAnchor }) {
  const vertices = plane.vertices;
  if (!vertices || vertices.length < 3) return null;

  // ViroPolygon se dibuja en XY y se rota -90° en X, lo que lleva (x, y) a
  // (x, 0, -y): por eso se pasa -z para que el contorno no quede espejado.
  const points = vertices.map(([x, , z]) => [x, -z] as [number, number]);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const width = Math.max(...xs) - Math.min(...xs);
  const depth = Math.max(...ys) - Math.min(...ys);

  return (
    <ViroPolygon
      vertices={points}
      holes={[]}
      rotation={[-90, 0, 0]}
      uvCoordinates={[0, 0, width / DOT_SPACING_M, depth / DOT_SPACING_M]}
      materials={["planeDots"]}
    />
  );
}

/**
 * Solo en desarrollo: junto al centro (azul, Anchor de ARCore) dibuja dos
 * marcas pequeñas para comparar estrategias de anclaje al caminar por la sala:
 * - naranja: pegada al plano de ARCore donde se fijó el centro;
 * - roja: en coordenadas de mundo fijas, sin ninguna corrección.
 */
function CenterComparison() {
  const center = useAppStore((s) => s.center);
  if (!center) return null;

  const lift = (p: Vec3, dy: number): Vec3 => [p[0], p[1] + dy, p[2]];
  return (
    <>
      <ViroQuad
        position={lift(center.initialPosition, 0.006)}
        rotation={[-90, 0, 0]}
        width={RETICLE_SIZE_M * 0.6}
        height={RETICLE_SIZE_M * 0.6}
        materials={["compareWorld"]}
      />
      {center.planeId && center.planeLocalPosition ? (
        <ViroARPlane anchorId={center.planeId}>
          <ViroQuad
            position={lift(center.planeLocalPosition, 0.005)}
            rotation={[-90, 0, 0]}
            width={RETICLE_SIZE_M * 0.8}
            height={RETICLE_SIZE_M * 0.8}
            materials={["comparePlane"]}
          />
        </ViroARPlane>
      ) : null}
    </>
  );
}

/**
 * Escena principal, al estilo del "Center" de Halo AR:
 * 1. Mientras no hay centro se dibujan los planos detectados con puntos y una
 *    retícula sigue el punto del piso bajo el centro de la pantalla.
 * 2. "Fijar centro" crea ahí un Anchor de ARCore. ARCore corrige la pose del
 *    ancla cuando refina su mapa, así que el centro se queda en el mismo punto
 *    real aunque el usuario camine por la sala y vuelva.
 * 3. Los muebles se colocan con la retícula o el marcador y se guardan
 *    relativos al centro, de modo que siguen sus correcciones.
 */
export function FurnitureScene() {
  const mode = useAppStore((s) => s.mode);
  const center = useAppStore((s) => s.center);
  const placedObjects = useAppStore((s) => s.placedObjects);
  const reticlePosition = useAppStore((s) => s.reticlePosition);
  const setReticlePosition = useAppStore((s) => s.setReticlePosition);
  const setTrackingReady = useAppStore((s) => s.setTrackingReady);
  const setCenter = useAppStore((s) => s.setCenter);
  const updateCenterPosition = useAppStore((s) => s.updateCenterPosition);
  const placeSelectedItem = useAppStore((s) => s.placeSelectedItem);

  const sceneRef = useRef<ViroARScene>(null);
  const lastReticleUpdate = useRef(0);
  const lastPlaneUpdate = useRef(new Map<string, number>());
  const lastCorrectionLog = useRef(0);
  const [planes, setPlanes] = useState(() => new Map<string, ViroAnchor>());

  // Mientras se busca dónde fijar el centro o dónde colocar un mueble.
  const aiming = !center || mode === "placing";

  const pinCenter = async () => {
    const scene = sceneRef.current;
    const target = useAppStore.getState().reticlePosition;
    if (!scene || !target) return;

    // createAnchoredNode necesita un hit test hecho con performARHitTest*. El
    // rayo puede cortar varios planos (en pisos brillantes ARCore detecta
    // planos "fantasma" en los reflejos, por debajo del piso real), así que se
    // usa el corte más cercano a la retícula y solo si de verdad está ahí.
    const results: ViroARHitTestResult[] = await scene.performARHitTestWithPosition(target);
    const hit = pickSurfaceHit(results, target);
    const node =
      hit && distance(hit.transform.position as Vec3, target) < PIN_TOLERANCE_M
        ? await scene.createAnchoredNode(hit)
        : null;
    if (__DEV__) {
      const where = hit ? fmt(hit.transform.position as Vec3) : "ninguno";
      console.log(`[AR] fijar centro: retícula ${fmt(target)}, corte ${where}, ancla ${node ? "sí" : "no"}`);
    }

    const position = (node?.transform?.position ?? target) as Vec3;
    const plane = nearestPlane(planes, position);
    setCenter({
      anchorId: node?.anchorId ?? null,
      position,
      initialPosition: position,
      planeId: plane?.anchorId ?? null,
      planeLocalPosition: plane
        ? worldToLocal(position, plane.position, plane.rotation)
        : null,
    });
  };

  useEffect(() => {
    pinCenterHandler = pinCenter;
    return () => {
      pinCenterHandler = null;
    };
  });

  const onCameraHitTest = ({ hitTestResults }: ViroCameraARHitTest) => {
    const now = Date.now();
    if (now - lastReticleUpdate.current < RETICLE_INTERVAL_MS) return;
    lastReticleUpdate.current = now;

    const hit = pickSurfaceHit(hitTestResults);
    const current = useAppStore.getState().reticlePosition;
    if (!hit) {
      if (current) setReticlePosition(null);
      return;
    }
    const position = hit.transform.position as Vec3;
    if (!current || distance(current, position) > 0.005) setReticlePosition(position);
  };

  const upsertPlane = (anchor: ViroAnchor) => {
    const now = Date.now();
    const last = lastPlaneUpdate.current.get(anchor.anchorId) ?? 0;
    if (now - last < PLANE_INTERVAL_MS) return;
    lastPlaneUpdate.current.set(anchor.anchorId, now);
    setPlanes((prev) => new Map(prev).set(anchor.anchorId, anchor));
  };

  const onAnchorUpdated = (anchor: ViroAnchor) => {
    if (anchor.type === "plane") {
      upsertPlane(anchor);
      return;
    }
    const current = useAppStore.getState().center;
    if (!current || anchor.anchorId !== current.anchorId) return;

    const position = anchor.position as Vec3;
    if (distance(current.position, position) < 0.002) return;
    updateCenterPosition(position);

    const now = Date.now();
    if (__DEV__ && now - lastCorrectionLog.current > 1000) {
      lastCorrectionLog.current = now;
      const cm = (distance(current.initialPosition, position) * 100).toFixed(1);
      console.log(`[AR] ARCore corrigió el ancla del centro: ${cm} cm desde que se fijó`);
    }
  };

  const onAnchorRemoved = (anchor: ViroAnchor) => {
    if (anchor.type !== "plane") return;
    lastPlaneUpdate.current.delete(anchor.anchorId);
    setPlanes((prev) => {
      const next = new Map(prev);
      next.delete(anchor.anchorId);
      return next;
    });
    if (__DEV__ && anchor.anchorId === useAppStore.getState().center?.planeId) {
      console.log("[AR] ARCore fusionó/quitó el plano del centro (desaparece la marca naranja)");
    }
  };

  const onMarker = (anchor: ViroAnchor) => {
    if (useAppStore.getState().mode !== "placing") return;
    placeSelectedItem(anchor.position, anchor.rotation);
  };

  return (
    <ViroARScene
      ref={sceneRef}
      anchorDetectionTypes={["PlanesHorizontal"]}
      displayPointCloud={aiming && !reticlePosition ? { maxPoints: 200 } : undefined}
      onCameraARHitTest={aiming ? onCameraHitTest : undefined}
      onAnchorFound={(a) => a.type === "plane" && upsertPlane(a)}
      onAnchorUpdated={onAnchorUpdated}
      onAnchorRemoved={(a) => a && onAnchorRemoved(a)}
      onTrackingUpdated={(state, reason) => {
        if (__DEV__) console.log(`[AR] tracking ${TRACKING_NAMES[state] ?? state} (reason ${reason})`);
        setTrackingReady(state === ViroTrackingStateConstants.TRACKING_NORMAL);
      }}
    >
      <ViroAmbientLight color="#ffffff" intensity={300} />
      <ViroDirectionalLight color="#ffffff" direction={[0, -1, -0.5]} />

      {!center
        ? [...planes.values()].map((plane) => (
            <ViroARPlane key={plane.anchorId} anchorId={plane.anchorId}>
              <PlaneDots plane={plane} />
            </ViroARPlane>
          ))
        : null}

      {aiming && reticlePosition ? (
        <ViroQuad
          position={reticlePosition}
          rotation={[-90, 0, 0]}
          width={RETICLE_SIZE_M}
          height={RETICLE_SIZE_M}
          materials={["reticle"]}
        />
      ) : null}

      {center ? (
        <ViroNode position={center.position}>
          <ViroQuad
            position={[0, 0.003, 0]}
            rotation={[-90, 0, 0]}
            width={CENTER_SIZE_M}
            height={CENTER_SIZE_M}
            materials={["center"]}
          />
          {placedObjects.map((obj) => (
            <ViroNode key={obj.id} position={obj.position} rotation={obj.rotation}>
              <ViroBox
                position={[0, CUBE_SIZE_M / 2, 0]}
                scale={[CUBE_SIZE_M, CUBE_SIZE_M, CUBE_SIZE_M]}
                materials={[`item_${obj.itemId}`]}
              />
            </ViroNode>
          ))}
        </ViroNode>
      ) : null}

      {__DEV__ ? <CenterComparison /> : null}

      {/* Buscar el marcador en cada frame le cuesta CPU a ARCore: solo al colocar. */}
      {mode === "placing" ? (
        <ViroARImageMarker
          target={FURNITURE_MARKER}
          onAnchorFound={onMarker}
          onAnchorUpdated={onMarker}
        />
      ) : null}
    </ViroARScene>
  );
}
