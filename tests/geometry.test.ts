import { describe, expect, it } from "vitest";
import { polygonMetrics, triangulatePolygon, validatePolygon } from "../src/geometry/polygon.js";
import { convertSquareMeters } from "../src/geometry/units.js";
import { calculateMeasuredTriangulation } from "../src/geometry/measured-triangulation.js";
describe("polygon geometry",()=>{
 it("calculates a 10 by 20 rectangle",()=>{expect(polygonMetrics([{x:0,y:0},{x:10,y:0},{x:10,y:20},{x:0,y:20}])).toEqual({areaM2:200,perimeterM:60});});
 it("rejects a self-intersecting bow tie",()=>{expect(()=>validatePolygon([{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}])).toThrow();});
 it("converts Egyptian land units",()=>{expect(convertSquareMeters(4200)).toMatchObject({feddan:1,qirat:24,sahm:576});});
 it("triangulates a concave polygon and preserves its area",()=>{
   const points=[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:2,y:2},{x:0,y:4}];
   const triangles=triangulatePolygon(points);
   expect(triangles).toHaveLength(3);
   const triangleArea=(a:number,b:number,c:number)=>{
     const p=points[a]!,q=points[b]!,r=points[c]!;
     return Math.abs((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x))/2;
   };
   expect(triangles.reduce((sum,t)=>sum+triangleArea(t.a,t.b,t.c),0)).toBeCloseTo(12,8);
   expect(polygonMetrics(points).areaM2).toBeCloseTo(12,8);
 });
 it("calculates a concave parcel from its sides and the selected internal diagonals",()=>{
   const points=[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:2,y:2},{x:0,y:4}];
   const triangles=triangulatePolygon(points);
   const sides=[4,4,Math.sqrt(8),Math.sqrt(8),4];
   const diagonals:Record<string,number>={};
   const boundary=new Set(["0-1","1-2","2-3","3-4","0-4"]);
   const keys=new Set<string>();
   triangles.forEach(tr=>[[tr.a,tr.b],[tr.b,tr.c],[tr.c,tr.a]].forEach(([a,b])=>{const k=a!<b!?`${a}-${b}`:`${b}-${a}`;if(!boundary.has(k))keys.add(k);}));
   // The sketch triangulation is validated independently; exact diagonal values are derived from the test geometry.
   keys.forEach(k=>{const [a,b]=k.split("-").map(Number);diagonals[k]=Math.hypot(points[a!]!.x-points[b!]!.x,points[a!]!.y-points[b!]!.y);});
   const result=calculateMeasuredTriangulation(sides,diagonals,triangles);
   expect(result.areaM2).toBeCloseTo(12,8);
   expect(result.perimeterM).toBeCloseTo(12+2*Math.sqrt(8),8);
 });
 it("triangulates clockwise concave polygons",()=>{
   const points=[{x:0,y:4},{x:2,y:2},{x:4,y:4},{x:4,y:0},{x:0,y:0}];
   expect(triangulatePolygon(points)).toHaveLength(3);
 });
});
