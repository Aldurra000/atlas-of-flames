import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/methodology")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Methodology — NATURAVISION" },
      { name: "description", content: "How NATURAVISION normalizes NASA FIRMS data, aggregates, builds baselines and flags anomalies." },
      { property: "og:title", content: "Methodology — NATURAVISION" },
      { property: "og:description", content: "Data sources, definitions, methods and limitations." },
    ],
  }),
  component: Methodology,
});

const S = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <section className="border-t border-border py-5">
    <h2 className="mb-2 text-lg font-semibold">{t}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
  </section>
);

function Methodology() {
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Methodology & Data Transparency</h1>
      <S t="Multi-disaster reports & provenance">
        <p>NASA EONET v3 supplies curated wildfire, flood, severe storm, landslide and drought event reports, attributed to their original agencies. This is not continuous global satellite coverage. One EONET event is counted once, using its latest valid point location and observation date; polygon reports retain their first actual boundary vertex for marker placement, explicitly labelled as not an event center, and display their outer ring simplified to about 256 vertices. These outlines are source-reported areas, not independently measured inundation. First observation and source observation count are retained. Magnitude units come from the source and are not comparable across categories. Open/closed status is the source's reporting status, not a guarantee of current physical conditions.</p>
        <p>USGS FDSN provides earthquake origin time, magnitude, magnitude type, depth and supporting source fields. Queries accept 1–90 days and magnitude ≥ 2.5, with a 5,000-event limit reported as incomplete when reached. Earthquakes are marked recorded, not open or ongoing. Failed feeds are reported separately and never replaced with samples. Returned and validated records are shown separately; missing reports do not establish no disaster.</p>
        <p>The dashboard uses source-reported events, excluding FIRMS pixels from its event total. FIRMS thermal detections remain a separate metric and layer, preventing pixel counts from masquerading as unique disasters. All event statistics, geographic lists, details and markers use the same category, country and date filters. Country assignment uses Natural Earth 1:110m; coastal and ocean events can remain unassigned.</p>
      </S>
      <S t="Historical disaster exploration & AI">
        <p>The historical explorer queries any past 1–90-day period supported by EONET and USGS. The timeline accumulates events through the selected UTC date using latest observation dates; it does not reconstruct earlier storm track positions or historical open/closed status. Descriptive half-window comparisons use reported counts and are not seasonal baselines. The original multi-year MODIS and VIIRS archive remains separate and unchanged.</p>
        <p>AI intelligence uses the displayed aggregate counts, source status, notable reports and available FIRMS statistics. It is asked to distinguish observations, analytical estimates and limitations, and never invent forecasts or official warnings. Output may contain errors and should be checked against source records. No evaluated predictive model, drought index, flood model, GPM precipitation grid, terrain model or independent NOAA storm forecast feed is connected.</p>
      </S>
      <S t="Oman geographic view">
        <p>Oman uses country-filtered events and FIRMS observations. Governorate controls center the globe on approximate governorate-capital locations for navigation only; no official governorate boundaries, governorate-specific event assignment or complete real-time coverage is claimed. Verified emergency information remains in the existing directory.</p>
      </S>
      <S t="Data source">
        <p>NASA FIRMS active-fire products (MODIS 1 km, VIIRS 375 m; NRT and Standard), retrieved through a server-side proxy using the FIRMS area API. The key is held server-side only. Requests retrieve each complete daily CSV for up to 10 days without the former 20,000-row sampling cap. NASA rows returned and validated records loaded are reported separately. Failed dates and malformed rows make totals incomplete; these are not complete global fire totals. Demo mode uses synthetic records generated in the browser and is always labeled.</p>
      </S>
      <S t="Detections vs fires vs burned area">
        <p>A detection is one satellite pixel flagged as containing at least one thermal anomaly during an overpass. One fire can produce many detections across pixels and overpasses; detection counts are not unique fire counts. Burned area requires different products (e.g. MCD64A1) which are not integrated.</p>
      </S>
      <S t="Normalization">
        <p>Each CSV row becomes a common record: lat/lon, acquisition date/time (UTC), product, instrument, satellite, confidence (VIIRS l/n/h; MODIS 0–100 mapped to low &lt;30, nominal &lt;80, high), brightness (VIIRS bright_ti4 / MODIS brightness), secondary brightness (bright_ti5 / bright_t31), FRP, day/night, scan, track, version. Original fields are preserved. Countries are assigned by point-in-polygon against Natural Earth 1:110m boundaries; coastal points may be unassigned. MODIS and VIIRS differ in resolution and sensitivity; counts from different products should not be compared directly.</p>
      </S>
      <S t="Aggregation & visualization">
        <p>Detections are binned into a regular lat/lon grid whose size depends on zoom (e.g. 2°, 0.5°, individual). Flame, column and heat symbols encode detection counts only — their size, color and motion are not physical fire measurements.</p>
      </S>
      <S t="Baselines & anomalies">
        <p>For a region and window of W days, the observed count is compared with the K = 8 preceding non-overlapping W-day windows. Windows with less than 80% of days available are excluded; partial windows are scaled. At least 28 preceding observed days and 4 valid baseline windows are required, otherwise the result is "Insufficient historical data". z = (observed − mean) / max(std, √mean, 1). A window is flagged elevated at z ≥ 2 and strong at z ≥ 3, with at least 10 detections. Thresholds are configurable in Historical Analysis. This trailing baseline does not model multi-year seasonality; a seasonal ramp-up can be flagged.</p>
      </S>
      <S t="Monitoring priorities">
        <p>score = 0.4·R + 0.3·P + 0.3·A (recent activity, persistence, anomaly). This is a monitoring aid, not a forecast. No weather, drought, vegetation or official-warning data is integrated.</p>
      </S>
      <S t="Long-term archive & multi-sensor harmonization">
        <p>Historical analysis uses NASA FIRMS yearly country archive files (public, no key): MODIS Terra/Aqua Collection 6.1 (1 km, ≈4 overpasses/day, 2000–2025) and VIIRS S-NPP (375 m, ≈2 overpasses/day, 2012–2025). Each file is summarized server-side into daily totals; the current year is not yet archived and comes only from the live view.</p>
        <p>Three metrics are shown, never mixed: (1) raw detections — every row; (2) vegetation-fire detections — type 0 with nominal/high confidence (MODIS ≥ 30), excluding volcanoes, static industrial sources and offshore flares; (3) harmonized fire-active cells — unique 0.05° (~5 km) grid cells with at least one such detection per UTC day. Collapsing onto a common grid removes duplicate pixels and repeated overpasses, reducing — not eliminating — differences caused by resolution and overpass frequency. VIIRS still detects smaller and cooler fires than MODIS, so the two series are displayed separately with their observed VIIRS/MODIS ratio for overlap years; they are not spliced or rescaled. The 20+ year trend uses MODIS alone for a consistent record. Cell counts are an activity index, not a number of fires or burned area.</p>
        <p>Unusual months: the selected month is compared with the same calendar month in all other retrieved years of the same sensor (at least 10 years required, otherwise "Insufficient historical data"). Flag "elevated" when z ≥ 2 and the value is ≥ 1.5× the baseline mean and ≥ 10; "strong" when z ≥ 3. Recurring critical periods: months whose long-term mean is ≥ 1.5× the average month and that rank in a year's top 3 in at least half of years. Archive files list detections only, so individual missing orbits cannot be distinguished from zero; years whose file could not be retrieved are shown hatched and excluded. Country files use NASA's own country assignment; a few map names may have no matching file and are reported as unavailable.</p>
        <p>Categories are kept separate throughout: observed satellite detections; statistical unusual-activity indicators; estimated risk (no model-based risk estimate is implemented); and official warnings (none are integrated — consult national agencies).</p>
      </S>
      <S t="Archive validation & caching">
        <p>Endpoint: https://firms.modaps.eosdis.nasa.gov/data/country/&#123;modis|viirs-snpp&#125;/&#123;year&#125;/&#123;sensor&#125;_&#123;year&#125;_&#123;Country&#125;.csv. Each year moves through: listed → archive exists (HTTP 200, not 404) → downloaded (full byte count received; server errors and short downloads are retried once) → validated (CSV header present; ≤ 5% malformed rows; ≤ 5% rows dated outside the requested year, otherwise rejected as mislabelled) → usable for statistics (≥ 1 validated row). Rejected, failed and missing years are never shown as zero. Validated archived years are cached in the browser because archived years are final.</p>
      </S>
      <S t="Fire Alert Center">
        <p>Alerts are computed per country from the two most recent loaded UTC days, using only nominal/high-confidence detections grouped into 0.5° cells. INFORMATIONAL: densest cell ≥ 5 detections. HIGH (observational): ≥ 25 detections with ≥ 5 high-confidence in one cell, newest ≤ 24 h old. MODERATE (statistical): elevated/strong trailing-baseline anomaly (HIGH if strong and fresh). CRITICAL is reserved for official warnings; none are integrated, so it is never produced. Alerts older than 72 h expire. Dismissing hides the notification until severity increases; the alert record stays listed. Alerts update only while the app is open; browser notifications need explicit permission; no email, SMS or push service is configured. Demo alerts are labelled SIMULATED and never trigger browser notifications.</p>
        <p>Detections are thermal anomalies, not confirmed wildfires; type/confidence fields cannot reliably separate agricultural burning from wildfires, so no such classification is claimed. Hotspot coordinates are pixel centres, not fire perimeters. Emergency numbers are shown only when verified from an official source (Oman: 9999, gov.om/emergency-numbers, checked 2026-10-26); the dialer opens only on explicit tap.</p>
      </S>
      <S t="Coverage & limitations">
        <p>Retrieved-day availability counts successful date responses divided by requested days; it is not geographic or satellite coverage. Annual profiles require at least 365 retrieved days and still do not establish multi-year seasonality. Days with no observations retrieved are shown as missing, distinct from zero detections. Clouds, overpass timing, smoke and sensor saturation affect detection. NRT data may be incomplete for the latest day. Short live ranges cannot support baselines.</p>
      </S>
    </article>
  );
}
