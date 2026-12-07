import { describe, expect, it } from "vitest";
import { polygonMetrics, validatePolygon } from "../src/geometry/polygon.js";
import { convertSquareMeters } from "../src/geometry/units.js";
describe("polygon geometry",()=>{
 it("calculates a 10 by 20 rectangle",()=>{expect(polygonMetrics([{x:0,y:0},{x:10,y:0},{x:10,y:20},{x:0,y:20}])).toEqual({areaM2:200,perimeterM:60});});
 it("rejects a self-intersecting bow tie",()=>{expect(()=>validatePolygon([{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}])).toThrow();});
 it("converts Egyptian land units",()=>{expect(convertSquareMeters(4200)).toMatchObject({feddan:1,qirat:24,sahm:576});});
});
