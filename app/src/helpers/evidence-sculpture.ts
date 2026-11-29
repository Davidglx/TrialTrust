import type { Point3, SculptureProjection } from '../types/geometry';

export function getKnotPoint(t: number, v: number): Point3 {
  const ring = 2 + Math.cos(t * 3);
  const radius = 0.17;
  return {
    x: (ring + radius * Math.cos(v)) * Math.cos(t * 2),
    y: (ring + radius * Math.cos(v)) * Math.sin(t * 2),
    z: Math.sin(t * 3) + radius * Math.sin(v),
  };
}

export function projectSculpturePoint(
  point: Point3,
  { width, height, rotation, angleX, angleY }: SculptureProjection,
): Point3 {
  const x = point.x * Math.cos(rotation) - point.y * Math.sin(rotation);
  const y = point.x * Math.sin(rotation) + point.y * Math.cos(rotation);
  const vertical = y * Math.cos(angleX) - point.z * Math.sin(angleX);
  const depth = y * Math.sin(angleX) + point.z * Math.cos(angleX);
  const horizontal = x * Math.cos(angleY) + depth * Math.sin(angleY);
  const scale = (width * 0.145 * 8) / (8 - depth);
  return { x: width / 2 + horizontal * scale, y: height / 2 + vertical * scale, z: depth };
}
