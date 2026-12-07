import "leaflet/dist/leaflet.css";
import "./style.css";
import L from "leaflet";
import { polygonMetrics } from "./geometry/polygon.js";
import { projectLocal } from "./geometry/geographic.js";
import { convertSquareMeters } from "./geometry/units.js";
import type { GeographicPoint } from "./geometry/types.js";

const STORAGE_KEY = "geom asaha.projects.v1";
const MAX_VERTICES = 100;
let points: GeographicPoint[] = [];
const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Application root #app was not found");

app.innerHTML = `<main class="shell">
<header class="top"><div class="brand"><div class="logo">♜</div><div><h1>GeoMasaha</h1><p>حلول القياس والمساحة | Falco Center</p></div></div><span class="tag">مرحلة الخرائط التفاعلية</span></header>
<section class="intro"><h2>قياس أرضك… ركنًا بعد ركن</h2><p>اختر طبقة الشوارع أو صور الأقمار الصناعية، ثم اضغط على الخريطة لإضافة أركان الأرض. يمكنك أيضًا إدخال الإحداثيات أو تسجيل موقعك.</p></section>
<section class="panel map-panel"><div class="map-heading"><h3>خريطة قياس الأرض</h3><span class="map-tip">اضغط على الخريطة لإضافة ركن</span></div><div id="map" role="application" aria-label="خريطة تفاعلية لإضافة أركان الأرض"></div><p class="map-attribution">الخرائط تتطلب اتصالًا بالإنترنت. طبقة الشوارع من OpenStreetMap، وصور الأقمار الصناعية من Esri.</p></section>
<section class="layout">
<div class="panel"><h3>إضافة ركن بالإحداثيات</h3><div class="fields"><div class="field"><label for="lat">خط العرض Latitude</label><input id="lat" type="number" step="any" placeholder="25.6872"></div><div class="field"><label for="lon">خط الطول Longitude</label><input id="lon" type="number" step="any" placeholder="32.6396"></div></div>
<div class="actions"><button class="btn" id="add">إضافة الركن</button><button class="btn secondary" id="gps">تحديد موقعي GPS</button><button class="btn secondary" id="undo">حذف آخر ركن</button><button class="btn danger" id="clear">مسح الكل</button></div>
<p class="status" id="status" aria-live="polite">ابدأ بالضغط على الخريطة أو أدخل إحداثيات الركن الأول.</p><div class="points" id="points"></div>
<div class="notice">تنبيه الدقة: GPS الهاتف تقديري وقد يتأثر بالمباني والسماء والجهاز. الحساب الحالي يستخدم إسقاطًا محليًا تقريبيًا للمساحات الصغيرة فقط، وليس بديلًا عن أجهزة المساحة أو RTK ولا يصلح لإثبات الحدود القانونية.</div></div>
<div class="panel"><h3>نتائج القياس</h3><div class="stats">
<div class="stat"><small>المساحة بالمتر المربع</small><strong id="m2">—</strong></div><div class="stat"><small>المحيط بالمتر</small><strong id="perimeter">—</strong></div>
<div class="stat"><small>الفدان</small><strong id="feddan">—</strong></div><div class="stat"><small>القيراط</small><strong id="qirat">—</strong></div><div class="stat"><small>السهم</small><strong id="sahm">—</strong></div><div class="stat"><small>عدد الأركان</small><strong id="count">0 / 100</strong></div></div>
<div class="actions"><button class="btn secondary" id="save">حفظ القياس على الجهاز</button><button class="btn secondary" id="export">تصدير CSV</button></div><p class="hint" id="saved">الحفظ محلي على هذا المتصفح فقط في هذه النسخة.</p></div>
</section><footer class="hint" style="text-align:center;margin-top:24px">implemented by Falco-center</footer></main>`;

const get = <T extends Element>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element: ${id}`);
  return element as unknown as T;
};
const say = (message: string) => { get<HTMLParagraphElement>("status").textContent = message; };
const map = L.map("map", { zoomControl: true }).setView([26.8, 30.8], 5);
const street = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
});
const satellite = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: 19, attribution: "Tiles &copy; Esri"
});
street.addTo(map);
L.control.layers({ "الشوارع": street, "الأقمار الصناعية": satellite }, undefined, { position: "topright" }).addTo(map);
const geometryLayer = L.layerGroup().addTo(map);

function clearStats() {
  for (const id of ["m2", "perimeter", "feddan", "qirat", "sahm"]) get<HTMLElement>(id).textContent = "—";
}
function drawGeometry() {
  geometryLayer.clearLayers();
  const latlngs = points.map(p => L.latLng(p.latitude, p.longitude));
  for (let i = 0; i < latlngs.length; i++) {
    L.marker(latlngs[i]!).bindTooltip(`الركن ${i + 1}`).addTo(geometryLayer);
  }
  if (latlngs.length === 2) L.polyline(latlngs, { color: "#e5bd5d", weight: 3 }).addTo(geometryLayer);
  if (latlngs.length >= 3) {
    try {
      polygonMetrics(projectLocal(points));
      L.polygon(latlngs, { color: "#dfbd65", weight: 3, fillColor: "#c8a34d", fillOpacity: 0.2 }).addTo(geometryLayer);
    } catch {
      L.polyline([...latlngs, latlngs[0]!], { color: "#d97757", weight: 2, dashArray: "6 6" }).addTo(geometryLayer);
    }
  }
}
function render() {
  get<HTMLElement>("count").textContent = `${points.length} / ${MAX_VERTICES}`;
  get<HTMLElement>("points").innerHTML = points.map((p, i) =>
    `<div class="point"><span>#${i + 1} · ${p.latitude.toFixed(6)}, ${p.longitude.toFixed(6)}</span><span>مسجل</span></div>`
  ).join("");
  drawGeometry();
  if (points.length < 3) { clearStats(); if (points.length === 2) say("أضف الركن الثالث لحساب المساحة."); return; }
  try {
    const metrics = polygonMetrics(projectLocal(points));
    const units = convertSquareMeters(metrics.areaM2);
    get<HTMLElement>("m2").textContent = metrics.areaM2.toFixed(2);
    get<HTMLElement>("perimeter").textContent = metrics.perimeterM.toFixed(2);
    get<HTMLElement>("feddan").textContent = units.feddan.toFixed(4);
    get<HTMLElement>("qirat").textContent = units.qirat.toFixed(3);
    get<HTMLElement>("sahm").textContent = units.sahm.toFixed(2);
    say("تم تحديث الشكل والنتائج. راجع تنبيه الدقة قبل الاعتماد على القياس.");
  } catch (error) {
    clearStats();
    say(error instanceof Error ? error.message : "تعذر حساب المضلع؛ راجع ترتيب الأركان.");
  }
}
function addPoint(point: GeographicPoint) {
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude) ||
      Math.abs(point.latitude) > 90 || Math.abs(point.longitude) > 180) {
    say("الإحداثيات غير صحيحة."); return;
  }
  if (points.length >= MAX_VERTICES) { say("وصلت إلى الحد الأقصى: 100 ركن."); return; }
  points.push(point);
  get<HTMLInputElement>("lat").value = String(point.latitude);
  get<HTMLInputElement>("lon").value = String(point.longitude);
  render();
}
map.on("click", event => {
  addPoint({ latitude: event.latlng.lat, longitude: event.latlng.lng });
});
get<HTMLButtonElement>("add").onclick = () => {
  const lat = get<HTMLInputElement>("lat").value;
  const lon = get<HTMLInputElement>("lon").value;
  if (!lat || !lon) { say("أدخل خط العرض وخط الطول أولًا."); return; }
  addPoint({ latitude: Number(lat), longitude: Number(lon) });
};
get<HTMLButtonElement>("gps").onclick = () => {
  if (!navigator.geolocation) { say("المتصفح لا يدعم تحديد الموقع."); return; }
  say("جارٍ طلب موقعك…");
  navigator.geolocation.getCurrentPosition(position => {
    const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
    map.setView([point.latitude, point.longitude], 18);
    addPoint(point);
    say(`تم تسجيل الموقع. دقة الجهاز المعلنة ±${Math.round(position.coords.accuracy)} متر.`);
  }, error => say(error.message), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
};
get<HTMLButtonElement>("undo").onclick = () => { points.pop(); render(); };
get<HTMLButtonElement>("clear").onclick = () => { points = []; render(); say("تم مسح النقاط من الشاشة."); };
get<HTMLButtonElement>("save").onclick = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(points));
    get<HTMLElement>("saved").textContent = "تم حفظ النقاط محليًا على هذا الجهاز.";
  } catch { say("تعذر الحفظ المحلي."); }
};
get<HTMLButtonElement>("export").onclick = () => {
  const rows = [["point", "latitude", "longitude"], ...points.map((p, i) => [String(i + 1), String(p.latitude), String(p.longitude)])];
  const blob = new Blob(["\uFEFF" + rows.map(row => row.join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "geom asaha-points.csv"; link.click(); URL.revokeObjectURL(url);
};
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) points = parsed.filter((p): p is GeographicPoint =>
      p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) &&
      Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180
    ).slice(0, MAX_VERTICES);
  }
} catch { /* Ignore invalid local draft. */ }
render();
if (points.length) {
  const bounds = L.latLngBounds(points.map(p => [p.latitude, p.longitude] as [number, number]));
  map.fitBounds(bounds, { padding: [35, 35], maxZoom: 17 });
}
