import type { GeographicPoint, Point2D } from "./types.js";
const EARTH_RADIUS_M = 6371008.8;
/** Local equirectangular projection for preliminary small-area display only. */
export function projectLocal(points: readonly GeographicPoint[]): Point2D[] {
 if (!points.length) return [];
 const lat0=points.reduce((s,p)=>s+p.latitude,0)/points.length;
 const lon0=points.reduce((s,p)=>s+p.longitude,0)/points.length;
 const phi0=lat0*Math.PI/180;
 return points.map(p=>({x:EARTH_RADIUS_M*(p.longitude-lon0)*Math.PI/180*Math.cos(phi0),y:EARTH_RADIUS_M*(p.latitude-lat0)*Math.PI/180}));
}
