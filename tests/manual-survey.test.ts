import { describe, expect, it } from "vitest";
import { calculateManualSurvey, requiredFanDiagonals } from "../src/geometry/manual-survey.js";

describe("manual side and diagonal survey", () => {
  it("calculates a triangle from its three sides without requesting a diagonal", () => {
    expect(requiredFanDiagonals(3)).toEqual([]);
    const result = calculateManualSurvey([3, 4, 5], {});
    expect(result.areaM2).toBeCloseTo(6, 10);
    expect(result.perimeterM).toBe(12);
  });

  it("calculates a rectangle from four sides and one diagonal", () => {
    expect(requiredFanDiagonals(4).map(d => d.to)).toEqual(["C"]);
    const result = calculateManualSurvey([10, 20, 10, 20], { 2: Math.sqrt(500) });
    expect(result.areaM2).toBeCloseTo(200, 8);
    expect(result.perimeterM).toBe(60);
    expect(result.triangleAreasM2).toHaveLength(2);
  });

  it("uses the optional second quadrilateral diagonal as an independent check", () => {
    const result = calculateManualSurvey([10, 20, 10, 20], { 2: Math.sqrt(500) }, Math.sqrt(500));
    expect(result.areaM2).toBeCloseTo(200, 8);
    expect(result.crossCheckAreaM2).toBeCloseTo(200, 8);
  });

  it("requests the minimum n-3 fan diagonals for a convex polygon", () => {
    expect(requiredFanDiagonals(5).map(d => d.to)).toEqual(["C", "D"]);
  });

  it("does not invent an area when a required diagonal is missing", () => {
    expect(() => calculateManualSurvey([10, 20, 10, 20], {})).toThrow(/A-C/);
  });

  it("rejects impossible triangle geometry", () => {
    expect(() => calculateManualSurvey([2, 3, 10], {})).toThrow();
  });
});
