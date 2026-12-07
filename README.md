# Geo-Masaha | جيو مساحة

**Geo-Masaha** is an offline-first land measurement and field-survey application by **Falco Center**.

The product is planned as a responsive web app (PWA) and an Android application, with a black-and-gold identity.

## Product goals
- Measure land by manually placing vertices or recording a walk/drive track.
- Calculate polygon area and perimeter with topology validation.
- Display Egyptian units (feddan, qirat, saham) and international units.
- Support street and satellite basemaps, including licensed offline map areas.
- Preserve measurement source, GNSS quality metadata and raw observations.
- Add external GNSS receiver support, with RTK/NTRIP where receiver and correction service allow it.
- Save projects locally while offline and synchronize securely when connectivity returns.
- Export PDF, spreadsheet and image reports.

## Current repository milestone
- Framework-independent TypeScript geometry core.
- Polygon validation: finite coordinates, minimum vertex count, duplicate adjacent points, non-adjacent edge intersections/touches and zero-area shapes.
- Polygon area and perimeter in planar metre coordinates.
- Egyptian and international area-unit conversion.
- Local geographic approximation helper for small extents only.
- Vitest tests and GitHub Actions CI workflow.

## Accuracy and legal limitations
The current latitude/longitude helper uses a local equirectangular approximation. It is for development and preliminary small-area calculations only. It is **not** a cadastral, legal-boundary or survey-grade method. Production surveying must use an appropriate documented coordinate reference system or geodesic method and be validated against known survey control.

Phone GNSS accuracy varies with device, sky visibility and environment. The app must display available accuracy/quality metadata and must not imply that phone GPS proves ownership or legal boundaries.

## Development
Requires Node.js 20 or newer.
```bash
npm install
npm test
npm run typecheck
```

See docs/architecture.md and docs/roadmap.md.


## تجربة التطبيق على الهاتف

بعد تفعيل GitHub Pages، افتح رابط التطبيق عبر HTTPS للسماح للمتصفح بطلب إذن GPS. بيانات القياس تحفظ محليًا على الجهاز ويمكن تصديرها بصيغة CSV. هذه النسخة تجريبية وليست بديلًا عن أجهزة الرفع المساحي المعتمدة.
