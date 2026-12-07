export interface Point2D { x: number; y: number; }
export type PointSource = "map" | "manual" | "gps";
export interface GPSReading {
  latitude: number;
  longitude: number;
  accuracyM: number;
  timestampMs: number;
}
export interface GeographicPoint {
  latitude: number;
  longitude: number;
  /** Browser-reported horizontal accuracy in metres; available for GPS fixes. */
  accuracyM?: number;
  /** Unix timestamp in milliseconds when the fix was captured. */
  timestampMs?: number;
  /** How the coordinate was entered. */
  source?: PointSource;
  /** Number of independent GPS fixes considered for this saved vertex. */
  sampleCount?: number;
  /** All raw GPS fixes captured for this vertex. */
  gpsSamples?: GPSReading[];
}
export interface PolygonMetrics { areaM2: number; perimeterM: number; }
export type GeometryErrorCode = "TOO_FEW_POINTS" | "NON_FINITE_COORDINATE" | "DUPLICATE_ADJACENT_POINTS" | "SELF_INTERSECTION" | "DEGENERATE_POLYGON";
export class GeometryError extends Error { constructor(public readonly code: GeometryErrorCode, message: string) { super(message); this.name = "GeometryError"; } }
