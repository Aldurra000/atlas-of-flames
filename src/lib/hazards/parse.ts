import type { Category, HazardEvent } from "./types";

const EONET_MAP: Record<string, Category> = {
  wildfires: "wildfires",
  floods: "floods",
  severeStorms: "storms",
  landslides: "landslides",
  drought: "drought",
};

type EonetGeom = { date: string; type: string; coordinates: unknown; magnitudeValue?: number | null; magnitudeUnit?: string | null };
type EonetEvent = { id: string; title: string; link?: string; closed: string | null; categories: { id: string }[]; sources: { id: string; url: string }[]; geometry: EonetGeom[] };

function pointOf(g: EonetGeom): [number, number] | null {
  if (g.type === "Point") {
    const [lon, lat] = g.coordinates as [number, number];
    return Number.isFinite(lat) && Number.isFinite(lon) ? [lat, lon] : null;
  }
  if (g.type === "Polygon") {
    const ring = (g.coordinates as [number, number][][])[0] ?? [];
    if (!ring.length) return null;
    const lon = ring.reduce((a, p) => a + p[0], 0) / ring.length;
    const lat = ring.reduce((a, p) => a + p[1], 0) / ring.length;
    return [lat, lon];
  }
  return null;
}

/** Normalize NASA EONET v3 events. Storm tracks keep their latest position; observation count is preserved. */
export function parseEonet(json: { events?: EonetEvent[] }): HazardEvent[] {
  const out: HazardEvent[] = [];
  for (const e of json.events ?? []) {
    const cat = EONET_MAP[e.categories[0]?.id ?? ""];
    if (!cat || !e.geometry?.length) continue;
    const geoms = [...e.geometry].sort((a, b) => a.date.localeCompare(b.date));
    const last = geoms[geoms.length - 1]!;
    const p = pointOf(last);
    if (!p) continue;
    const mag = geoms.reduce<EonetGeom | null>((m, g) => (g.magnitudeValue != null && (!m || (g.magnitudeValue ?? 0) > (m.magnitudeValue ?? 0)) ? g : m), null);
    out.push({
      id: e.id,
      category: cat,
      title: e.title,
      lat: p[0],
      lon: p[1],
      date: last.date,
      firstDate: geoms[0]!.date,
      observations: geoms.length,
      magnitude: mag?.magnitudeValue != null ? { value: mag.magnitudeValue, unit: mag.magnitudeUnit ?? "" } : null,
      depthKm: null,
      status: e.closed ? "closed" : "open",
      source: `NASA EONET · ${e.sources.map((s) => s.id).join(", ") || "unattributed"}`,
      sourceUrl: e.sources[0]?.url ?? e.link ?? null,
      country: null,
      extra: e.closed ? { closed: e.closed } : {},
    });
  }
  return out;
}

type UsgsFeature = { id: string; properties: { mag: number | null; place: string | null; time: number; updated: number; url: string; alert: string | null; tsunami: number; sig: number; magType: string | null; type: string }; geometry: { coordinates: [number, number, number] } };

export function parseUsgs(json: { features?: UsgsFeature[] }): HazardEvent[] {
  return (json.features ?? [])
    .filter((f) => f.properties.type === "earthquake" && f.geometry?.coordinates)
    .map((f) => {
      const [lon, lat, depth] = f.geometry.coordinates;
      const t = new Date(f.properties.time).toISOString();
      const extra: Record<string, string> = { significance: String(f.properties.sig), "updated": new Date(f.properties.updated).toISOString() };
      if (f.properties.alert) extra["PAGER alert"] = f.properties.alert;
      if (f.properties.tsunami) extra["tsunami flag"] = "yes (USGS flag, not a warning)";
      return {
        id: `usgs-${f.id}`,
        category: "earthquakes" as const,
        title: f.properties.place ? `M${f.properties.mag ?? "?"} · ${f.properties.place}` : `M${f.properties.mag ?? "?"} earthquake`,
        lat,
        lon,
        date: t,
        firstDate: t,
        observations: 1,
        magnitude: f.properties.mag != null ? { value: f.properties.mag, unit: f.properties.magType ?? "M" } : null,
        depthKm: Number.isFinite(depth) ? depth : null,
        status: "closed" as const,
        source: "USGS Earthquake Hazards Program",
        sourceUrl: f.properties.url,
        country: null,
        extra,
      };
    });
}
