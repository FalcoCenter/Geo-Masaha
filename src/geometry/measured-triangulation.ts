import { GeometryError } from "./types.js";
import type { PolygonTriangle } from "./polygon.js";

export interface MeasuredTriangulationResult {
  areaM2: number;
  perimeterM: number;
  triangleAreasM2: number[];
}

function heron(a:number,b:number,c:number):number {
  if (![a,b,c].every(v=>Number.isFinite(v)&&v>0)) throw new GeometryError("NON_FINITE_COORDINATE","كل الأطوال والأقطار يجب أن تكون أرقامًا موجبة.");
  const t=1e-9*Math.max(a,b,c,1);
  if(a+b<=c+t||a+c<=b+t||b+c<=a+t) throw new GeometryError("DEGENERATE_POLYGON","الأطوال لا تكوّن مثلثًا صالحًا؛ راجع القياسات.");
  const s=(a+b+c)/2, v=s*(s-a)*(s-b)*(s-c);
  if(v<=0) throw new GeometryError("DEGENERATE_POLYGON","مساحة أحد المثلثات تساوي صفرًا.");
  return Math.sqrt(v);
}
const edgeKey=(a:number,b:number)=>a<b?`${a}-${b}`:`${b}-${a}`;

/** Computes area from boundary sides plus the internal diagonals of a user-selected valid triangulation. */
export function calculateMeasuredTriangulation(
  sidesM:readonly number[],
  diagonalsM:Readonly<Record<string,number>>,
  triangles:readonly PolygonTriangle[]
):MeasuredTriangulationResult {
  const n=sidesM.length;
  if(n<3||triangles.length!==n-2) throw new GeometryError("TOO_FEW_POINTS","ارسم حدود الأرض وأدخل أطوال جميع أضلاعها أولًا.");
  if(sidesM.some(v=>!Number.isFinite(v)||v<=0)) throw new GeometryError("NON_FINITE_COORDINATE","أدخل طولًا موجبًا لكل ضلع، بما فيه الضلع الختامي.");
  const edgeLength=(a:number,b:number):number=>{
    if((a+1)%n===b) return sidesM[a]!;
    if((b+1)%n===a) return sidesM[b]!;
    const value=diagonalsM[edgeKey(a,b)];
    if(value===undefined||!Number.isFinite(value)||value<=0) throw new GeometryError("NON_FINITE_COORDINATE",`أدخل طول القطر ${String.fromCharCode(65+a)}–${String.fromCharCode(65+b)}.`);
    return value;
  };
  const triangleAreasM2=triangles.map(t=>heron(edgeLength(t.a,t.b),edgeLength(t.b,t.c),edgeLength(t.c,t.a)));
  return {areaM2:triangleAreasM2.reduce((s,a)=>s+a,0),perimeterM:sidesM.reduce((s,a)=>s+a,0),triangleAreasM2};
}
