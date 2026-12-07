import { GeometryError, type Point2D, type PolygonMetrics } from "./types.js";
const EPS = 1e-9;
function cross(a: Point2D,b: Point2D,c: Point2D): number { return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x); }
function onSegment(a: Point2D,b: Point2D,p: Point2D): boolean {
  return Math.abs(cross(a,b,p))<=EPS && p.x>=Math.min(a.x,b.x)-EPS && p.x<=Math.max(a.x,b.x)+EPS && p.y>=Math.min(a.y,b.y)-EPS && p.y<=Math.max(a.y,b.y)+EPS;
}
function segmentsIntersect(a: Point2D,b: Point2D,c: Point2D,d: Point2D): boolean {
  const o1=cross(a,b,c),o2=cross(a,b,d),o3=cross(c,d,a),o4=cross(c,d,b);
  const properAB=(o1>EPS&&o2< -EPS)||(o1< -EPS&&o2>EPS),properCD=(o3>EPS&&o4< -EPS)||(o3< -EPS&&o4>EPS);
  if(properAB&&properCD)return true;
  return (Math.abs(o1)<=EPS&&onSegment(a,b,c))||(Math.abs(o2)<=EPS&&onSegment(a,b,d))||(Math.abs(o3)<=EPS&&onSegment(c,d,a))||(Math.abs(o4)<=EPS&&onSegment(c,d,b));
}
export function validatePolygon(points: readonly Point2D[]): void {
  if(points.length<3)throw new GeometryError("TOO_FEW_POINTS","A polygon needs at least 3 points.");
  for(const p of points)if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw new GeometryError("NON_FINITE_COORDINATE","All coordinates must be finite numbers.");
  const n=points.length;
  for(let i=0;i<n;i++){const a=points[i]!,b=points[(i+1)%n]!;if(Math.hypot(a.x-b.x,a.y-b.y)<=EPS)throw new GeometryError("DUPLICATE_ADJACENT_POINTS","Adjacent points must be distinct.");}
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(j===i+1||(i===0&&j===n-1))continue;if(segmentsIntersect(points[i]!,points[(i+1)%n]!,points[j]!,points[(j+1)%n]!))throw new GeometryError("SELF_INTERSECTION","Polygon edges intersect or touch non-adjacently.");}
  if(Math.abs(signedArea(points))<=EPS)throw new GeometryError("DEGENERATE_POLYGON","Polygon area is zero or numerically negligible.");
}
export function signedArea(points: readonly Point2D[]): number { let sum=0;for(let i=0;i<points.length;i++){const a=points[i]!,b=points[(i+1)%points.length]!;sum+=a.x*b.y-b.x*a.y;}return sum/2; }
export function polygonArea(points: readonly Point2D[]): number { validatePolygon(points);return Math.abs(signedArea(points)); }
export function polygonPerimeter(points: readonly Point2D[]): number { validatePolygon(points);let total=0;for(let i=0;i<points.length;i++){const a=points[i]!,b=points[(i+1)%points.length]!;total+=Math.hypot(b.x-a.x,b.y-a.y);}return total; }
export function polygonMetrics(points: readonly Point2D[]): PolygonMetrics { return {areaM2:polygonArea(points),perimeterM:polygonPerimeter(points)}; }

export interface PolygonTriangle { a: number; b: number; c: number; }

/** Ear-clipping triangulation for simple polygons, including concave polygons.
 * Returned indices refer to the original points array. The polygon must be
 * simple and non-self-intersecting; coordinates must use a consistent planar
 * projection (the caller handles geographic projection).
 */
export function triangulatePolygon(points: readonly Point2D[]): PolygonTriangle[] {
  validatePolygon(points);
  const remaining = points.map((_, index) => index);
  const orientation = Math.sign(signedArea(points));
  const triangles: PolygonTriangle[] = [];
  const pointInTriangle = (p: Point2D, a: Point2D, b: Point2D, c: Point2D): boolean => {
    const c1 = cross(a, b, p) * orientation;
    const c2 = cross(b, c, p) * orientation;
    const c3 = cross(c, a, p) * orientation;
    return c1 >= -EPS && c2 >= -EPS && c3 >= -EPS;
  };
  let guard = points.length * points.length;
  while (remaining.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < remaining.length; i++) {
      const prev = remaining[(i + remaining.length - 1) % remaining.length]!;
      const curr = remaining[i]!;
      const next = remaining[(i + 1) % remaining.length]!;
      const a = points[prev]!, b = points[curr]!, c = points[next]!;
      if (cross(a, b, c) * orientation <= EPS) continue;
      let containsVertex = false;
      for (const candidate of remaining) {
        if (candidate === prev || candidate === curr || candidate === next) continue;
        if (pointInTriangle(points[candidate]!, a, b, c)) {
          containsVertex = true;
          break;
        }
      }
      if (containsVertex) continue;
      triangles.push({ a: prev, b: curr, c: next });
      remaining.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) {
      throw new GeometryError("DEGENERATE_POLYGON", "تعذر تقسيم المضلع إلى مثلثات؛ راجع الأركان المتقاربة أو المتداخلة.");
    }
  }
  if (remaining.length !== 3) {
    throw new GeometryError("DEGENERATE_POLYGON", "تعذر إكمال تقسيم المضلع إلى مثلثات.");
  }
  triangles.push({ a: remaining[0]!, b: remaining[1]!, c: remaining[2]! });
  return triangles;
}
