import type { Vec3 } from "@/types";

const RAD = Math.PI / 180;

export const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const rotX = ([x, y, z]: Vec3, deg: number): Vec3 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return [x, y * c - z * s, y * s + z * c];
};

const rotY = ([x, y, z]: Vec3, deg: number): Vec3 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return [x * c + z * s, y, -x * s + z * c];
};

const rotZ = ([x, y, z]: Vec3, deg: number): Vec3 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return [x * c - y * s, x * s + y * c, z];
};

/**
 * Pasa un punto de mundo al espacio local de un nodo con esa posición y
 * rotación (grados, R = Rx·Ry·Rz como en Viro): local = Rᵀ·(p − origen).
 */
export function worldToLocal(point: Vec3, origin: Vec3, rotation: Vec3): Vec3 {
  const d: Vec3 = [point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]];
  return rotZ(rotY(rotX(d, -rotation[0]), -rotation[1]), -rotation[2]);
}
