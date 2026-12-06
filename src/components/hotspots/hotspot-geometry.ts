import type { Hotspot, Point, SvgViewBox } from '../../types/property.ts';

export function getHotspotPolygons(hotspot: Pick<Hotspot, 'points' | 'polygons'>): Point[][] {
  if (hotspot.polygons && hotspot.polygons.length > 0) {
    return hotspot.polygons;
  }
  return [hotspot.points];
}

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

function orientation(a: Point, b: Point, c: Point): number {
  const cross = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
  if (Math.abs(cross) < 1e-9) {
    return 0;
  }
  return cross > 0 ? 1 : 2;
}

function isPointOnSegment(a: Point, p: Point, b: Point): boolean {
  return (
    p.x >= Math.min(a.x, b.x) - 1e-9 &&
    p.x <= Math.max(a.x, b.x) + 1e-9 &&
    p.y >= Math.min(a.y, b.y) - 1e-9 &&
    p.y <= Math.max(a.y, b.y) + 1e-9
  );
}

function segmentsIntersect(a1: Point, a2: Point, b1: Point, b2: Point): boolean {
  const o1 = orientation(a1, a2, b1);
  const o2 = orientation(a1, a2, b2);
  const o3 = orientation(b1, b2, a1);
  const o4 = orientation(b1, b2, a2);

  if (o1 !== o2 && o3 !== o4) {
    return true;
  }
  if (o1 === 0 && isPointOnSegment(a1, b1, a2)) return true;
  if (o2 === 0 && isPointOnSegment(a1, b2, a2)) return true;
  if (o3 === 0 && isPointOnSegment(b1, a1, b2)) return true;
  if (o4 === 0 && isPointOnSegment(b1, a2, b2)) return true;
  return false;
}

function isPointInOrOnPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[j];
    const b = polygon[i];
    if (orientation(a, b, point) === 0 && isPointOnSegment(a, point, b)) {
      return true;
    }
    const intersects =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

export function doPolygonsOverlap(a: Point[], b: Point[]): boolean {
  if (a.length < 3 || b.length < 3) {
    return false;
  }

  for (let i = 0; i < a.length; i += 1) {
    const a1 = a[i];
    const a2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j += 1) {
      const b1 = b[j];
      const b2 = b[(j + 1) % b.length];
      if (segmentsIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }

  return isPointInOrOnPolygon(a[0], b) || isPointInOrOnPolygon(b[0], a);
}

export function isHotspotObjectWithinViewBox(
  hotspot: Pick<Hotspot, 'points' | 'polygons'>,
  viewBox: SvgViewBox,
): boolean {
  const polygons = getHotspotPolygons(hotspot);
  return polygons.length > 0 && polygons.every((pts) => isHotspotWithinViewBox(pts, viewBox));
}

export function doHotspotsOverlap(
  a: Pick<Hotspot, 'points' | 'polygons'>,
  b: Pick<Hotspot, 'points' | 'polygons'>,
): boolean {
  const polysA = getHotspotPolygons(a);
  const polysB = getHotspotPolygons(b);
  for (const polyA of polysA) {
    for (const polyB of polysB) {
      if (doPolygonsOverlap(polyA, polyB)) {
        return true;
      }
    }
  }
  return false;
}
