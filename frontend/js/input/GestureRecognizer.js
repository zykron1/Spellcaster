import { GAME_CONFIG } from "../config.js";

/**
 * GestureRecognizer — analyzes a recorded stroke and classifies it
 * into a spell symbol: | or -
 *
 * Uses geometric analysis on raw pixel coordinates.
 */
export class GestureRecognizer {
  constructor() {
    this._rawPoints = [];
    this._simplified = [];
  }

  addPoint(x, y) {
    const pts = this._rawPoints;
    if (pts.length > 0) {
      const last = pts[pts.length - 1];
      const dx = x - last.x;
      const dy = y - last.y;
      if (dx * dx + dy * dy < 9) return;
    }
    this._rawPoints.push({ x, y });
  }

  beginStroke() {
    this._rawPoints.length = 0;
    this._simplified.length = 0;
  }

  endStroke() {
    if (this._rawPoints.length < GAME_CONFIG.GESTURE_MIN_POINTS) return null;

    this._simplified = this._simplify(
      this._rawPoints,
      GAME_CONFIG.GESTURE_SIMPLIFY_EPSILON || 5
    );

    return this._classifyLine(this._simplified) || this._classifyCircle(this._rawPoints);
  }

  _simplify(points, epsilon) {
    if (points.length <= 2) return [...points];

    let maxDist = 0;
    let maxIdx = 0;
    const start = points[0];
    const end = points[points.length - 1];

    for (let i = 1; i < points.length - 1; i++) {
      const d = this._perpendicularDist(points[i], start, end);
      if (d > maxDist) {
        maxDist = d;
        maxIdx = i;
      }
    }

    if (maxDist > epsilon) {
      const left = this._simplify(points.slice(0, maxIdx + 1), epsilon);
      const right = this._simplify(points.slice(maxIdx), epsilon);
      return left.slice(0, -1).concat(right);
    }

    return [start, end];
  }

  _perpendicularDist(point, lineStart, lineEnd) {
    const dx = lineEnd.x - lineStart.x;
    const dy = lineEnd.y - lineStart.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
      const ex = point.x - lineStart.x;
      const ey = point.y - lineStart.y;
      return Math.sqrt(ex * ex + ey * ey);
    }
    const t =
      ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / lenSq;
    const projX = lineStart.x + t * dx;
    const projY = lineStart.y + t * dy;
    const ex = point.x - projX;
    const ey = point.y - projY;
    return Math.sqrt(ex * ex + ey * ey);
  }

  _classifyLine(pts) {
    if (pts.length < 2) return null;
    const start = pts[0];
    const end = pts[pts.length - 1];
    const dx = Math.abs(end.x - start.x);
    const dy = Math.abs(end.y - start.y);
    const aspect = Math.max(dx, dy) / (Math.min(dx, dy) || 0.001);

    if (aspect >= GAME_CONFIG.GESTURE_LINE_ASPECT_RATIO) {
      for (let i = 1; i < pts.length - 1; i++) {
        if (this._perpendicularDist(pts[i], start, end) > 30) {
          return null;
        }
      }
      if (dy > dx) return "|";
      return "-";
    }
    return null;
  }

  _classifyCircle(pts) {
    if (pts.length < 12) return null;

    let cx = 0, cy = 0;
    for (const p of pts) {
      cx += p.x;
      cy += p.y;
    }
    cx /= pts.length;
    cy /= pts.length;

    let totalRadius = 0;
    const radii = [];
    for (const p of pts) {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const r = Math.sqrt(dx * dx + dy * dy);
      radii.push(r);
      totalRadius += r;
    }
    const avgRadius = totalRadius / pts.length;
    if (avgRadius < 20) return null;

    let variance = 0;
    for (const r of radii) {
      variance += (r - avgRadius) * (r - avgRadius);
    }
    variance /= pts.length;
    if (Math.sqrt(variance) / avgRadius > 0.35) return null;

    const start = pts[0];
    const end = pts[pts.length - 1];
    const endDist = Math.sqrt((start.x - end.x) ** 2 + (start.y - end.y) ** 2);
    if (endDist > avgRadius * 0.8) return null;

    let totalCross = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const v1x = pts[i].x - cx;
      const v1y = pts[i].y - cy;
      const v2x = pts[i + 1].x - cx;
      const v2y = pts[i + 1].y - cy;
      totalCross += v1x * v2y - v1y * v2x;
    }

    return totalCross > 0 ? "↻" : "↺";
  }

  getRawPoints() {
    return this._rawPoints;
  }
}
