import "leaflet/dist/leaflet.css";
import "./style.css";
import L from "leaflet";
import { polygonMetrics } from "./geometry/polygon.js";
import { calculateManualSurvey, vertexLabel } from "./geometry/manual-survey.js";
import { projectLocal } from "./geometry/geographic.js";
import { convertSquareMeters } from "./geometry/units.js";
import type { GeographicPoint, PointSource } from "./geometry/types.js";

const STORAGE_KEY = "geom asaha.projects.v1";
const MAX_VERTICES = 100;
const GPS_SAMPLE_COUNT = 3;
let points: GeographicPoint[] = [];
let pendingGpsPointIndex: number | null = null;
const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Application root #app was not found");

app.innerHTML = `<main class="shell">
<header class="top"><div class="brand"><div class="logo">♜</div><div><h1>GeoMasaha</h1><p>حلول القياس والمساحة | Falco Center</p></div></div><span class="tag">اختبار ميداني تجريبي</span></header>
<section class="intro"><h2>قياس أرضك… ركنًا بعد ركن</h2><p>اختر طبقة الشوارع أو صور الأقمار الصناعية، ثم اضغط على الخريطة لإضافة أركان الأرض. للاختبار الميداني استخدم تسجيل GPS متعدد القراءات عند كل ركن.</p></section>
<section class="panel map-panel"><div class="map-heading"><h3>خريطة قياس الأرض</h3><span class="map-tip">اضغط على الخريطة لإضافة ركن</span></div><div id="map" role="application" aria-label="خريطة تفاعلية لإضافة أركان الأرض"></div><p class="map-attribution">الخرائط تتطلب اتصالًا بالإنترنت. طبقة الشوارع من OpenStreetMap، وصور الأقمار الصناعية من Esri.</p></section>
<section class="layout">
<div class="panel"><h3>إضافة ركن بالإحداثيات</h3><div class="fields"><div class="field"><label for="lat">خط العرض Latitude</label><input id="lat" type="number" step="any" placeholder="25.6872"></div><div class="field"><label for="lon">خط الطول Longitude</label><input id="lon" type="number" step="any" placeholder="32.6396"></div></div>
<p class="workflow">طريقة التسجيل: أضف الركن أولًا ثم اضغط GPS ليحدّث نفس الركن بثلاث قراءات، أو اضغط GPS مباشرة لإنشاء ركن جديد. لا تضغط «إضافة الركن» مرة ثانية بعد نجاح GPS.</p><div class="actions"><button class="btn" id="add">إضافة الركن</button><button class="btn secondary" id="gps">تسجيل GPS (3 قراءات)</button><button class="btn secondary" id="review-map">مراجعة الركن على Google Maps</button><button class="btn secondary" id="undo">حذف آخر ركن</button><button class="btn danger" id="clear">مسح الكل</button></div>
<p class="status" id="status" aria-live="polite">ابدأ بالضغط على الخريطة أو أدخل إحداثيات الركن الأول.</p><div class="points" id="points"></div>
<div class="quality" id="quality" aria-live="polite">بيانات GPS: لا توجد قراءات مسجلة بعد.</div>
<div class="notice">تنبيه الدقة: الهاتف يسجل دقة GPS التي يعلنها نظام التشغيل، وهي تقديرية وليست ضمانًا للخطأ الفعلي. اختر كل ركن من موضع ثابت وواضح، وكرر القياس. لا تستخدم هذه النتائج لإثبات الحدود القانونية أو أعمال الرفع المساحي المعتمدة.</div></div>
<div class="panel"><h3>نتائج القياس</h3><div class="stats">
<div class="stat"><small>المساحة بالمتر المربع</small><strong id="m2">—</strong></div><div class="stat"><small>المحيط بالمتر</small><strong id="perimeter">—</strong></div>
<div class="stat"><small>الفدان</small><strong id="feddan">—</strong></div><div class="stat"><small>القيراط</small><strong id="qirat">—</strong></div><div class="stat"><small>السهم</small><strong id="sahm">—</strong></div><div class="stat"><small>عدد الأركان</small><strong id="count">0 / 100</strong></div></div>
<div class="actions"><button class="btn secondary" id="save">حفظ القياس على الجهاز</button><button class="btn secondary" id="export">تصدير CSV للاختبار</button></div><p class="hint" id="saved">الحفظ محلي على هذا المتصفح فقط في هذه النسخة.</p></div>
</section>
<section class="panel manual-survey" aria-labelledby="manual-title">
<h3 id="manual-title">القياس اليدوي بالأضلاع والأقطار</h3>
<p class="workflow">أدخل أطوال الأضلاع بالترتيب: AB ثم BC ثم CD… وآخر ضلع يغلق الشكل من آخر ركن إلى A. سيقترح البرنامج أقل أقطار لازمة للتقسيم إلى مثلثات.</p>
<div id="manual-sides" class="fields"></div>
<div class="actions"><button class="btn secondary" id="manual-add-side" type="button">إضافة ضلع</button><button class="btn secondary" id="manual-reset" type="button">إعادة ضبط القياس اليدوي</button></div>
<div id="manual-diagonals"></div>
<div class="actions"><button class="btn" id="manual-calculate" type="button">احسب المساحة اليدوية</button></div>
<div class="quality" id="manual-guidance" aria-live="polite">ابدأ بإدخال ثلاثة أضلاع على الأقل.</div>
<div class="stats"><div class="stat"><small>المساحة اليدوية (م²)</small><strong id="manual-area">—</strong></div><div class="stat"><small>المحيط اليدوي (م)</small><strong id="manual-perimeter">—</strong></div><div class="stat"><small>عدد المثلثات</small><strong id="manual-triangles">—</strong></div></div>
<p class="notice">حساب الإحداثيات يدعم الأرض المحدبة والمقعرة بشرط أن يكون الحد مغلقًا وغير متقاطع. أما القياس اليدوي الحالي بالأضلاع والأقطار فيفترض أرضًا محدبة؛ وللأرض المقعرة يلزم رسم شكلها أو إدخال اتجاهات/زوايا إضافية لتحديد تقسيم داخلي صحيح. لا يمكن استنتاج المساحة من أطوال الأضلاع وحدها في كل الأشكال.</p>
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
function renderQuality() {
  const gpsPoints = points.filter(p => p.source === "gps" && Number.isFinite(p.accuracyM));
  const sampleTotal = gpsPoints.reduce((sum, p) => sum + (p.gpsSamples?.length ?? p.sampleCount ?? 0), 0);
  const average = gpsPoints.length
    ? gpsPoints.reduce((sum, p) => sum + (p.accuracyM ?? 0), 0) / gpsPoints.length
    : null;
  get<HTMLElement>("quality").textContent = gpsPoints.length
    ? `أركان GPS: ${gpsPoints.length} من ${points.length} · إجمالي القراءات الخام المحفوظة: ${sampleTotal} · متوسط الدقة المعلنة للقراءة المختارة: ±${average!.toFixed(1)} م. جميع العينات محفوظة في CSV.`
    : "بيانات GPS: لا توجد قراءات GPS مسجلة؛ الأركان الحالية يدوية أو من الخريطة.";
}
function drawGeometry() {
  geometryLayer.clearLayers();
  const latlngs = points.map(p => L.latLng(p.latitude, p.longitude));
  for (let i = 0; i < latlngs.length; i++) {
    const p = points[i]!;
    const detail = p.source === "gps" && Number.isFinite(p.accuracyM)
      ? ` · دقة معلنة ±${p.accuracyM!.toFixed(1)} م`
      : "";
    L.marker(latlngs[i]!).bindTooltip(`الركن ${i + 1}${detail}`).addTo(geometryLayer);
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
  get<HTMLElement>("points").innerHTML = points.map((p, i) => {
    const method = p.source === "gps" ? `GPS · ${p.gpsSamples?.length ?? p.sampleCount ?? 0} عينات · ±${(p.accuracyM ?? 0).toFixed(1)}م` : p.source === "manual" ? "يدوي · بانتظار GPS اختياري" : "الخريطة · بانتظار GPS اختياري";
    return `<div class="point"><span>#${i + 1} · ${p.latitude.toFixed(6)}, ${p.longitude.toFixed(6)}</span><span>${method}</span></div>`;
  }).join("");
  renderQuality();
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
    say("تم تحديث الشكل والنتائج. راجع دقة GPS والتنبيه قبل الاعتماد على القياس.");
  } catch (error) {
    clearStats();
    say(error instanceof Error ? error.message : "تعذر حساب المضلع؛ راجع ترتيب الأركان.");
  }
}
function addPoint(point: GeographicPoint, source: PointSource = point.source ?? "manual") {
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude) ||
      Math.abs(point.latitude) > 90 || Math.abs(point.longitude) > 180) {
    say("الإحداثيات غير صحيحة."); return;
  }
  if (points.length >= MAX_VERTICES) { say("وصلت إلى الحد الأقصى: 100 ركن."); return; }
  points.push({ ...point, source });
  pendingGpsPointIndex = source === "gps" ? null : points.length - 1;
  get<HTMLInputElement>("lat").value = String(point.latitude);
  get<HTMLInputElement>("lon").value = String(point.longitude);
  render();
}
function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, {
    enableHighAccuracy: true, timeout: 25000, maximumAge: 0
  }));
}
map.on("click", event => {
  addPoint({ latitude: event.latlng.lat, longitude: event.latlng.lng, source: "map" }, "map");
});
get<HTMLButtonElement>("add").onclick = () => {
  const lat = get<HTMLInputElement>("lat").value;
  const lon = get<HTMLInputElement>("lon").value;
  if (!lat || !lon) { say("أدخل خط العرض وخط الطول أولًا."); return; }
  addPoint({ latitude: Number(lat), longitude: Number(lon), source: "manual" }, "manual");
};
get<HTMLButtonElement>("gps").onclick = async () => {
  if (!navigator.geolocation) { say("المتصفح لا يدعم تحديد الموقع."); return; }
  if (points.length >= MAX_VERTICES) { say("وصلت إلى الحد الأقصى: 100 ركن."); return; }
  const button = get<HTMLButtonElement>("gps");
  button.disabled = true;
  say(`جارٍ جمع ${GPS_SAMPLE_COUNT} قراءات GPS… ابقَ ثابتًا في موضع الركن.`);
  try {
    const readings: GeolocationPosition[] = [];
    for (let i = 0; i < GPS_SAMPLE_COUNT; i++) {
      say(`قراءة GPS ${i + 1} من ${GPS_SAMPLE_COUNT}… ابقَ ثابتًا.`);
      readings.push(await getPosition());
      if (i < GPS_SAMPLE_COUNT - 1) await new Promise(resolve => window.setTimeout(resolve, 1200));
    }
    const best = readings.reduce((a, b) => a.coords.accuracy <= b.coords.accuracy ? a : b);
    const point: GeographicPoint = {
      latitude: best.coords.latitude,
      longitude: best.coords.longitude,
      accuracyM: best.coords.accuracy,
      timestampMs: best.timestamp,
      source: "gps",
      sampleCount: readings.length,
      gpsSamples: readings.map(r => ({
        latitude: r.coords.latitude,
        longitude: r.coords.longitude,
        accuracyM: r.coords.accuracy,
        timestampMs: r.timestamp
      }))
    };
    map.setView([point.latitude, point.longitude], 19);
    if (pendingGpsPointIndex !== null && pendingGpsPointIndex === points.length - 1) {
      points[pendingGpsPointIndex] = point;
      pendingGpsPointIndex = null;
      get<HTMLInputElement>("lat").value = String(point.latitude);
      get<HTMLInputElement>("lon").value = String(point.longitude);
      render();
    } else {
      addPoint(point, "gps");
    }
    say(`تم حفظ الركن ${points.length} مع ${readings.length} قراءات GPS منفصلة. أفضل دقة معلنة ±${point.accuracyM!.toFixed(1)} متر؛ القيمة تقديرية وليست ضمانًا للدقة الفعلية.`);
  } catch (error) {
    const message = error instanceof GeolocationPositionError
      ? error.code === error.PERMISSION_DENIED ? "تم رفض إذن الموقع. اسمح للمتصفح باستخدام الموقع ثم أعد المحاولة."
        : error.code === error.POSITION_UNAVAILABLE ? "إشارة الموقع غير متاحة حاليًا؛ جرّب مكانًا مفتوحًا."
        : "انتهت مهلة قراءة GPS؛ أعد المحاولة في مكان مفتوح."
      : "تعذر تسجيل GPS؛ تحقق من إذن الموقع والاتصال بخدمات الموقع.";
    say(message);
  } finally {
    button.disabled = false;
  }
};
get<HTMLButtonElement>("review-map").onclick = () => {
  const latest = points[points.length - 1];
  const latInput = get<HTMLInputElement>("lat").value.trim();
  const lonInput = get<HTMLInputElement>("lon").value.trim();
  const latitude = latest?.latitude ?? Number(latInput);
  const longitude = latest?.longitude ?? Number(lonInput);
  if ((!latest && (!latInput || !lonInput)) ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    say("أضف ركنًا أو سجّل GPS أولًا، ثم افتح مراجعته على الخريطة.");
    return;
  }
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(latitude + "," + longitude)}`;
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.click();
  say(`تم طلب فتح موقع الركن للمراجعة على Google Maps: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}. ارجع إلى GeoMasaha بعد المراجعة؛ بيانات القياس تظل محفوظة.`);
};
get<HTMLButtonElement>("undo").onclick = () => { points.pop(); pendingGpsPointIndex = null; render(); };
get<HTMLButtonElement>("clear").onclick = () => { points = []; pendingGpsPointIndex = null; render(); say("تم مسح النقاط من الشاشة."); };
get<HTMLButtonElement>("save").onclick = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(points));
    get<HTMLElement>("saved").textContent = "تم حفظ الإحداثيات وبيانات جودة GPS محليًا على هذا الجهاز.";
  } catch { say("تعذر الحفظ المحلي."); }
};
get<HTMLButtonElement>("export").onclick = () => {
  const rows = [
    ["point", "record_type", "latitude", "longitude", "selected_accuracy_m", "sample_count", "sample_index", "sample_latitude", "sample_longitude", "sample_accuracy_m", "sample_timestamp_iso"],
    ...points.flatMap((p, i) => {
      if (p.source !== "gps" || !p.gpsSamples?.length) {
        return [[String(i + 1), p.source ?? "unknown", String(p.latitude), String(p.longitude),
          p.accuracyM === undefined ? "" : String(p.accuracyM),
          p.sampleCount === undefined ? "" : String(p.sampleCount), "", "", "", "",
          p.timestampMs === undefined ? "" : new Date(p.timestampMs).toISOString()]];
      }
      return p.gpsSamples.map((sample, sampleIndex) => [
        String(i + 1), "gps_sample", String(p.latitude), String(p.longitude),
        p.accuracyM === undefined ? "" : String(p.accuracyM), String(p.gpsSamples!.length),
        String(sampleIndex + 1), String(sample.latitude), String(sample.longitude),
        String(sample.accuracyM), new Date(sample.timestampMs).toISOString()
      ]);
    })
  ];
  const blob = new Blob(["\uFEFF" + rows.map(row => row.join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "GeoMasaha-field-test.csv"; link.click(); URL.revokeObjectURL(url);
};
try {

const manualSideValues: { value: string; unit: string }[] = [{value:"",unit:"m"},{value:"",unit:"m"},{value:"",unit:"m"}];
const manualDiagonalValues = new Map<number,{value:string;unit:string}>();
let manualBDValue = {value:"",unit:"m"};
const unitToMeters: Record<string,number> = {mm:0.001,cm:0.01,m:1};
function manualMeters(value:string,unit:string):number { return Number(value)*(unitToMeters[unit]??1); }
function manualRenderInputs() {
  get<HTMLElement>("manual-sides").innerHTML = manualSideValues.map((item,i) => {
    const a = vertexLabel(i);
    const b = vertexLabel(i+1);
    const label = i === manualSideValues.length-1 ? `الضلع الختامي ${a} → A` : `الضلع ${a} → ${b}`;
    return `<div class="field"><label for="manual-side-${i}">${label}</label><div class="fields"><input id="manual-side-${i}" type="number" min="0" step="any" inputmode="decimal" placeholder="الطول" value="${item.value}"><select id="manual-unit-${i}" aria-label="وحدة الضلع"><option value="mm" ${item.unit==="mm"?"selected":""}>ملليمتر</option><option value="cm" ${item.unit==="cm"?"selected":""}>سنتيمتر</option><option value="m" ${item.unit==="m"?"selected":""}>متر</option></select></div></div>`;
  }).join("");
  manualSideValues.forEach((item,i) => {
    get<HTMLInputElement>(`manual-side-${i}`).oninput = e => item.value = (e.target as HTMLInputElement).value;
    get<HTMLSelectElement>(`manual-unit-${i}`).onchange = e => item.unit = (e.target as HTMLSelectElement).value;
  });
  const n = manualSideValues.length, required = Math.max(0,n-3);
  if (!required) { get<HTMLElement>("manual-diagonals").innerHTML = '<p class="hint">المثلث لا يحتاج أقطارًا إضافية.</p>'; return; }
  get<HTMLElement>("manual-diagonals").innerHTML = `<h4>الأقطار الإضافية المطلوبة</h4><div class="fields">${Array.from({length:required},(_,i)=>{
    const index=i+2, label=vertexLabel(index), item=manualDiagonalValues.get(index)??{value:"",unit:"m"};
    return `<div class="field"><label for="manual-diag-${index}">القطر A → ${label}</label><div class="fields"><input id="manual-diag-${index}" type="number" min="0" step="any" inputmode="decimal" placeholder="طول القطر" value="${item.value}"><select id="manual-diag-unit-${index}"><option value="mm" ${item.unit==="mm"?"selected":""}>ملليمتر</option><option value="cm" ${item.unit==="cm"?"selected":""}>سنتيمتر</option><option value="m" ${item.unit==="m"?"selected":""}>متر</option></select></div></div>`;
  }).join("")}</div><p class="hint">عدد الأقطار: ${required} · عدد المثلثات: ${n-2}</p>`;
  for(let index=2;index<=n-2;index++){
    const item=manualDiagonalValues.get(index)??{value:"",unit:"m"};
    get<HTMLInputElement>(`manual-diag-${index}`).oninput=e=>{item.value=(e.target as HTMLInputElement).value;manualDiagonalValues.set(index,item);};
    get<HTMLSelectElement>(`manual-diag-unit-${index}`).onchange=e=>{item.unit=(e.target as HTMLSelectElement).value;manualDiagonalValues.set(index,item);};
    manualDiagonalValues.set(index,item);
  }
  if(n===4){
    get<HTMLElement>("manual-diagonals").innerHTML += '<div class="field"><label for="manual-diag-bd">قطر إضافي اختياري B → D للتحقق</label><div class="fields"><input id="manual-diag-bd" type="number" min="0" step="any" placeholder="طول القطر الثاني" value="'+manualBDValue.value+'"><select id="manual-diag-bd-unit"><option value="mm" '+(manualBDValue.unit==="mm"?"selected":"")+'>ملليمتر</option><option value="cm" '+(manualBDValue.unit==="cm"?"selected":"")+'>سنتيمتر</option><option value="m" '+(manualBDValue.unit==="m"?"selected":"")+'>متر</option></select></div></div><p class="hint">القطر AC يكفي للحساب، وBD اختياري للتحقق من توافق القياسات.</p>';
    get<HTMLInputElement>("manual-diag-bd").oninput=e=>manualBDValue.value=(e.target as HTMLInputElement).value;
    get<HTMLSelectElement>("manual-diag-bd-unit").onchange=e=>manualBDValue.unit=(e.target as HTMLSelectElement).value;
  }
}
get<HTMLButtonElement>("manual-add-side").onclick=()=>{if(manualSideValues.length>=MAX_VERTICES)return;manualSideValues.push({value:"",unit:"m"});manualRenderInputs();};
get<HTMLButtonElement>("manual-reset").onclick=()=>{manualSideValues.splice(0,manualSideValues.length,{value:"",unit:"m"},{value:"",unit:"m"},{value:"",unit:"m"});manualDiagonalValues.clear();manualBDValue={value:"",unit:"m"};manualRenderInputs();for(const id of ["manual-area","manual-perimeter","manual-triangles"])get<HTMLElement>(id).textContent="—";get<HTMLElement>("manual-guidance").textContent="تمت إعادة الضبط.";};
get<HTMLButtonElement>("manual-calculate").onclick=()=>{
  try{
    const sides=manualSideValues.map(x=>manualMeters(x.value,x.unit));
    const diagonals:Record<number,number>={};
    for(const [i,x] of manualDiagonalValues)diagonals[i]=manualMeters(x.value,x.unit);
    const bd=manualSideValues.length===4&&manualBDValue.value.trim()?manualMeters(manualBDValue.value,manualBDValue.unit):undefined;
    const result=calculateManualSurvey(sides,diagonals,bd);
    get<HTMLElement>("manual-area").textContent=result.areaM2.toFixed(2);
    get<HTMLElement>("manual-perimeter").textContent=result.perimeterM.toFixed(2);
    get<HTMLElement>("manual-triangles").textContent=String(result.triangleAreasM2.length);
    get<HTMLElement>("manual-guidance").textContent=result.crossCheckAreaM2===undefined?"اكتمل الحساب. القطر الثاني اختياري ولم يُستخدم للتحقق.":"اكتمل الحساب واجتاز القطر الثاني فحص التوافق؛ مساحة التحقق "+result.crossCheckAreaM2.toFixed(2)+" م².";
  }catch(error){
    for(const id of ["manual-area","manual-perimeter","manual-triangles"])get<HTMLElement>(id).textContent="—";
    get<HTMLElement>("manual-guidance").textContent=error instanceof Error?error.message:"تعذر الحساب؛ راجع الأطوال.";
  }
};
manualRenderInputs();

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
