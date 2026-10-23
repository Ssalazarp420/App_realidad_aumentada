/** Un mueble del inventario. Los modelos 3D se agregan en la Fase 4. */
export type CatalogItem = {
  id: string;
  name: string;
  description: string;
  /** Color de la miniatura provisional, hasta tener imágenes reales. */
  color: string;
  /** Emoji provisional para la miniatura. */
  emoji: string;
};

/**
 * Estados de la pantalla AR (equivalen a los eventos del GameManager del curso):
 * - `menu`: vista AR con la toolbar.
 * - `inventory`: panel de inventario abierto.
 * - `placing`: se eligió un item y se está buscando dónde colocarlo.
 * - `editing`: hay un objeto colocado seleccionado (mover/rotar/eliminar).
 */
export type AppMode = "menu" | "inventory" | "placing" | "editing";

export type Vec3 = [number, number, number];

/**
 * Punto del piso que el usuario fija antes de colocar muebles (como el
 * "Center" de Halo AR). Está atado a un Anchor de ARCore: cuando ARCore
 * corrige su mapa (por ejemplo, al volver a una zona ya vista), mueve el
 * ancla y con ella todo lo colocado, para que siga en el mismo punto real.
 */
export type ARCenter = {
  /** Id del Anchor de ARCore, o null si no se pudo crear. */
  anchorId: string | null;
  /** Pose actual del ancla en coordenadas de mundo. */
  position: Vec3;
  /** Pose al fijarlo, sin correcciones (para comparar en desarrollo). */
  initialPosition: Vec3;
  /** Plano donde se fijó y posición local en él (comparación en desarrollo). */
  planeId: string | null;
  planeLocalPosition: Vec3 | null;
};

/** Un objeto colocado en la escena, con su pose relativa al centro. */
export type PlacedObject = {
  id: string;
  itemId: string;
  /** Desplazamiento respecto al centro, en metros. */
  position: Vec3;
  /** Rotación en grados (solo la usa el marcador, que puede estar inclinado). */
  rotation: Vec3;
};
