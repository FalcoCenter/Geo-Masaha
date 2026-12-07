import { GeometryError } from "./types.js";

export interface ManualSurveyResult {
  areaM2: number;
  perimeterM: number;
  triangleAreasM2: number[];
  crossCheckAreaM2?: number;
}

export interface RequiredDiagonal {
  from: "A";
  to: string;
  vertexIndex: number;
}

/**
 * A side-only polygon does not generally have a uniquely determined area.
 * For a convex n-gon, this fan triangulation requests the minimum n-3
 * independent diagonals from A to C, D, ... before calculating area.
 */
export function requiredFanDiagonals(vertexCount: number): RequiredDiagonal[] {
  if (!Number.isInteger(vertexCount) || vertexCount < 3 || vertexCount > 100) {
    throw new GeometryError("TOO_FEW_POINTS", "عدد الأركان يجب أن يكون من 3 إلى 100.");
  }
  return Array.from({ length: Math.max(0, vertexCount - 3) }, (_, index) => {
    const vertexIndex = index + 2;
    return { from: "A" as const, to: vertexLabel(vertexIndex), vertexIndex };
  });
}

export function vertexLabel(index: number): string {
  let n = index;
  let label = "";
  while (n >= 0) {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

function heron(a: number, b: number, c: number): number {
  if (![a, b, c].every(value => Number.isFinite(value) && value > 0)) {
    throw new GeometryError("NON_FINITE_COORDINATE", "كل الأطوال يجب أن تكون أرقامًا موجبة.");
  }
  const tolerance = 1e-9 * Math.max(a, b, c, 1);
  if (a + b <= c + tolerance || a + c <= b + tolerance || b + c <= a + tolerance) {
    throw new GeometryError("DEGENERATE_POLYGON", "الأطوال لا تكوّن مثلثًا صالحًا؛ راجع الضلع أو القطر.");
  }
  const s = (a + b + c) / 2;
  const value = s * (s - a) * (s - b) * (s - c);
  if (value <= 0) throw new GeometryError("DEGENERATE_POLYGON", "مساحة أحد المثلثات تساوي صفرًا.");
  return Math.sqrt(value);
}

/**
 * sidesM contains AB, BC, ..., and the closing side back to A.
 * diagonalsM maps a vertex index to the A-to-that-vertex diagonal:
 * index 2 means AC, index 3 means AD, etc.
 *
 * The fan assumes a convex, simple polygon with A-to-interior diagonals
 * lying inside the parcel. Concave parcels need a different triangulation.
 */
export function calculateManualSurvey(
  sidesM: readonly number[],
  diagonalsM: Readonly<Record<number, number>>,
  quadrilateralOtherDiagonalM?: number
): ManualSurveyResult {
  const n = sidesM.length;
  if (n < 3 || n > 100) {
    throw new GeometryError("TOO_FEW_POINTS", "أدخل أطوال ثلاثة أضلاع على الأقل، بحد أقصى 100 ركن.");
  }
  if (sidesM.some(value => !Number.isFinite(value) || value <= 0)) {
    throw new GeometryError("NON_FINITE_COORDINATE", "كل أطوال الأضلاع يجب أن تكون موجبة وصحيحة.");
  }
  const required = requiredFanDiagonals(n);
  for (const diagonal of required) {
    if (!Number.isFinite(diagonalsM[diagonal.vertexIndex]) || diagonalsM[diagonal.vertexIndex]! <= 0) {
      throw new GeometryError("NON_FINITE_COORDINATE", `أدخل طول القطر A-${diagonal.to} أولًا.`);
    }
  }

  const radial = (vertexIndex: number): number =>
    vertexIndex === 0 ? 0 : vertexIndex === 1 ? sidesM[0]! : diagonalsM[vertexIndex]!;
  const triangleAreasM2: number[] = [];
  for (let i = 1; i <= n - 2; i++) {
    const aToCurrent = radial(i);
    const boundarySide = sidesM[i]!;
    const aToNext = i + 1 === n - 1 ? sidesM[n - 1]! : radial(i + 1);
    triangleAreasM2.push(heron(aToCurrent, boundarySide, aToNext));
  }

  const areaM2 = triangleAreasM2.reduce((sum, area) => sum + area, 0);
  let crossCheckAreaM2: number | undefined;
  if (n === 4 && quadrilateralOtherDiagonalM !== undefined) {
    const bd = quadrilateralOtherDiagonalM;
    const alternateFirst = heron(sidesM[0]!, sidesM[3]!, bd);
    const alternateSecond = heron(sidesM[1]!, sidesM[2]!, bd);
    crossCheckAreaM2 = alternateFirst + alternateSecond;
    const allowedDifference = Math.max(0.02, areaM2 * 0.005);
    if (Math.abs(crossCheckAreaM2 - areaM2) > allowedDifference) {
      throw new GeometryError("DEGENERATE_POLYGON", "القطر الثاني BD لا يتفق مع الأضلاع والقطر AC؛ راجع القياسات.");
    }
  }
  return {
    areaM2,
    perimeterM: sidesM.reduce((sum, side) => sum + side, 0),
    triangleAreasM2,
    ...(crossCheckAreaM2 === undefined ? {} : { crossCheckAreaM2 })
  };
}
