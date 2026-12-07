/** GeoMasaha area and distance unit conversions. */
export const SQ_METERS_PER_FEDDAN = 4200;
export const SQ_METERS_PER_QIRAT = 175;
export const SQ_METERS_PER_SAHM = 7.291666666666667;

export type EgyptianAreaUnit = "m2" | "feddan" | "qirat" | "sahm";

export function convertSquareMeters(squareMeters: number) {
  if (!Number.isFinite(squareMeters) || squareMeters < 0) {
    throw new RangeError("Area must be a finite, non-negative number.");
  }
  return {
    m2: squareMeters,
    feddan: squareMeters / SQ_METERS_PER_FEDDAN,
    qirat: squareMeters / SQ_METERS_PER_QIRAT,
    sahm: squareMeters / SQ_METERS_PER_SAHM,
  };
}
