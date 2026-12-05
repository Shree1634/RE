import type { Point, SvgViewBox } from '../../types/property.ts';

export function formatPolygonPoints(points: Point[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ');
}

/**
 * Computes the geometric centroid (center of mass) of a polygon.
 * Falls back to vertex average if area is near zero.
 */
export function getPolygonCentroid(points: Point[]): Point {
  if (points.length === 0) {
    return { x: 0, y: 0 };
  }
  if (points.length < 3) {
    const sum = points.reduce(
      (acc, pt) => ({ x: acc.x + pt.x, y: acc.y + pt.y }),
      { x: 0, y: 0 },
    );
    return {
      x: Math.round(sum.x / points.length),
      y: Math.round(sum.y / points.length),
    };
  }

  let signedArea = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < points.length; i += 1) {
    const p0 = points[i];
    const p1 = points[(i + 1) % points.length];
    const cross = p0.x * p1.y - p1.x * p0.y;
    signedArea += cross;
    cx += (p0.x + p1.x) * cross;
    cy += (p0.y + p1.y) * cross;
  }

  signedArea *= 0.5;
  if (Math.abs(signedArea) < 1e-3) {
    const sum = points.reduce(
      (acc, pt) => ({ x: acc.x + pt.x, y: acc.y + pt.y }),
      { x: 0, y: 0 },
    );
    return {
      x: Math.round(sum.x / points.length),
      y: Math.round(sum.y / points.length),
    };
  }

  return {
    x: Math.round(cx / (6 * signedArea)),
    y: Math.round(cy / (6 * signedArea)),
  };
}

export function isHotspotWithinViewBox(
  points: Point[],
  viewBox: SvgViewBox,
): boolean {
  if (points.length < 3) {
    return false;
  }

  const maxX = viewBox.minX + viewBox.width;
  const maxY = viewBox.minY + viewBox.height;

  return points.every(
    (pt) =>
      Number.isFinite(pt.x) &&
      Number.isFinite(pt.y) &&
      pt.x >= viewBox.minX &&
      pt.x <= maxX &&
      pt.y >= viewBox.minY &&
      pt.y <= maxY,
  );
}
