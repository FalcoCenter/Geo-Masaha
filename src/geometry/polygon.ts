import { GeometryError, type Point2D, type PolygonMetrics } from "./types.js";
const EPS = 1e-9;
function cross(a: Point2D,b: Point2D,c: Point2D): number {
  return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
}
function onSegment(a: Point2D,b: Point2D,p: Point2D): boolean {
  return Math.abs(cross(a,b,p))&lt;=EPS &&
    p.x&gt;=Math.min(a.x,b.x)-EPS && p.x&lt;=Math.max(a.x,b.x)+EPS &&
    p.y&gt;=Math.min(a.y,b.y)-EPS && p.y&lt;=Math.max(a.y,b.y)+EPS;
}
function segmentsIntersect(a: Point2D,b: Point2D,c: Point2D,d: Point2D): boolean {
  const o1=cross(a,b,c), o2=cross(a,b,d), o3=cross(c,d,a), o4=cross(c,d,b);
  const properAB=(o1&gt;EPS&&o2&lt; -EPS)||(o1&lt; -EPS&&o2&gt;EPS);
  const properCD=(o3&gt;EPS&&o4&lt; -EPS)||(o3&lt; -EPS&&o4&gt;EPS);
  if(properAB&&properCD) return true;
  return (Math.abs(o1)&lt;=EPS&&onSegment(a,b,c)) ||
    (Math.abs(o2)&lt;=EPS&&onSegment(a,b,d)) ||
    (Math.abs(o3)&lt;=EPS&&onSegment(c,d,a)) ||
    (Math.abs(o4)&lt;=EPS&&onSegment(c,d,b));
}
export function validatePolygon(points: readonly Point2D[]): void {
  if(points.length&lt;3) throw new GeometryError("TOO_FEW_POINTS","A polygon needs at least 3 points.");
  for(const p of points) if(!Number.isFinite(p.x)||!Number.isFinite(p.y))
    throw new GeometryError("NON_FINITE_COORDINATE","All coordinates must be finite numbers.");
  const n=points.length;
  for(let i=0;i&lt;n;i++){
    const a=points[i]!, b=points[(i+1)%n]!;
    if(Math.hypot(a.x-b.x,a.y-b.y)&lt;=EPS)
      throw new GeometryError("DUPLICATE_ADJACENT_POINTS","Adjacent points must be distinct.");
  }
  for(let i=0;i&lt;n;i++) for(let j=i+1;j&lt;n;j++){
    if(j===i+1||(i===0&&j===n-1)) continue;
    if(segmentsIntersect(points[i]!,points[(i+1)%n]!,points[j]!,points[(j+1)%n]!))
      throw new GeometryError("SELF_INTERSECTION","Polygon edges intersect or touch non-adjacently.");
  }
  if(Math.abs(signedArea(points))&lt;=EPS)
    throw new GeometryError("DEGENERATE_POLYGON","Polygon area is zero or numerically negligible.");
}
export function signedArea(points: readonly Point2D[]): number {
  let sum=0;
  for(let i=0;i&lt;points.length;i++){
    const a=points[i]!,b=points[(i+1)%points.length]!;
    sum+=a.x*b.y-b.x*a.y;
  }
  return sum/2;
}
export function polygonArea(points: readonly Point2D[]): number {
  validatePolygon(points); return Math.abs(signedArea(points));
}
export function polygonPerimeter(points: readonly Point2D[]): number {
  validatePolygon(points); let total=0;
  for(let i=0;i&lt;points.length;i++){
    const a=points[i]!,b=points[(i+1)%points.length]!;
    total+=Math.hypot(b.x-a.x,b.y-a.y);
  }
  return total;
}
export function polygonMetrics(points: readonly Point2D[]): PolygonMetrics {
  return {areaM2:polygonArea(points),perimeterM:polygonPerimeter(points)};
    }
