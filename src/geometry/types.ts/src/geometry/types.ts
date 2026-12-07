export interface Point2D {
  /** Coordinates in metres in a documented local projected CRS. */
  x: number;
  y: number;
}
export interface GeographicPoint { latitude: number; longitude: number; }
export interface PolygonMetrics { areaM2: number; perimeterM: number; }
export type GeometryErrorCode =
  | "TOO_FEW_POINTS" | "NON_FINITE_COORDINATE" | "DUPLICATE_ADJACENT_POINTS"
  | "SELF_INTERSECTION" | "DEGENERATE_POLYGON";
export class GeometryError extends Error {
  constructor(public readonly code: GeometryErrorCode, message: string) {
    super(message); this.name = "GeometryError";
  }
}
