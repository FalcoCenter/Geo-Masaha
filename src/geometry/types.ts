export interface Point2D { x: number; y: number; }
export type PointSource = "map" | "manual" | "gps";

/**
 * Legacy phone-browser GPS sample. Kept unchanged for compatibility with
 * existing saved projects and CSV exports.
 */
export interface GPSReading {
  latitude: number;
  longitude: number;
  accuracyM: number;
  timestampMs: number;
}

/** Receiver technology that supplied a positioning fix. */
export type PositioningSource = "phone_gps" | "external_gnss";

/** Quality/status reported by a GNSS receiver or correction solution. */
export type GnssFixQuality =
  | "standalone"
  | "dgps"
  | "rtk_float"
  | "rtk_fixed"
  | "unknown";

/** Physical connection used by an external GNSS receiver. */
export type GnssTransport = "internal" | "bluetooth" | "usb" | "unknown";

/** Source of differential/RTK corrections, when applicable. */
export type GnssCorrectionSource =
  | "none"
  | "ntrip"
  | "local_base"
  | "sbas"
  | "unknown";

/**
 * Metadata describing the positioning solution for one accepted coordinate.
 * All fields are optional because phone GPS and different GNSS receivers
 * expose different levels of information.
 */
export interface PositioningMetadata {
  source: PositioningSource;
  receiverName?: string;
  receiverModel?: string;
  transport?: GnssTransport;
  fixQuality?: GnssFixQuality;
  horizontalAccuracyM?: number;
  verticalAccuracyM?: number;
  satellitesUsed?: number;
  hdop?: number;
  correctionAgeSeconds?: number;
  correctionSource?: GnssCorrectionSource;
  coordinateReferenceSystem?: string;
  timestampMs?: number;
}

/** Generic raw fix format for future phone/external GNSS collection. */
export interface PositioningReading {
  latitude: number;
  longitude: number;
  timestampMs: number;
  horizontalAccuracyM?: number;
  verticalAccuracyM?: number;
  satellitesUsed?: number;
  hdop?: number;
  fixQuality?: GnssFixQuality;
  source: PositioningSource;
  receiverName?: string;
  receiverModel?: string;
  transport?: GnssTransport;
  correctionAgeSeconds?: number;
  correctionSource?: GnssCorrectionSource;
}

/**
 * A saved vertex. New positioning fields are optional so projects saved by
 * older GeoMasaha versions remain readable without migration.
 */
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
  /** All raw GPS fixes captured for this vertex (legacy format). */
  gpsSamples?: GPSReading[];
  /** Receiver and solution metadata for the accepted coordinate. */
  positioning?: PositioningMetadata;
  /** Raw fixes from a phone or external GNSS receiver, when available. */
  positioningSamples?: PositioningReading[];
}

export interface PolygonMetrics { areaM2: number; perimeterM: number; }
export type GeometryErrorCode = "TOO_FEW_POINTS" | "NON_FINITE_COORDINATE" | "DUPLICATE_ADJACENT_POINTS" | "SELF_INTERSECTION" | "DEGENERATE_POLYGON";
export class GeometryError extends Error { constructor(public readonly code: GeometryErrorCode, message: string) { super(message); this.name = "GeometryError"; } }
