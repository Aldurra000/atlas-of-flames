import { z } from "zod";
import type { Category, HazardEvent } from "./types";

const EONET_MAP: Record<string, Category> = {
  wildfires: "wildfires",
  floods: "floods",
  severeStorms: "storms",
  landslides: "landslides",
  drought: "drought",
};
const coordinate = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const timestamp = z.string().refine((s) => Number.isFinite(Date.parse(s)));
const magnitudeFields = {
  date: timestamp,
  magnitudeValue: z.number().finite().nullish(),
  magnitudeUnit: z.string().nullish(),
};
const geometry = z.discriminatedUnion("type", [
  z.object({ ...magnitudeFields, type: z.literal("Point"), coordinates: coordinate }),
  z.object({
    ...magnitudeFields,
    type: z.literal("Polygon"),
    coordinates: z.array(z.array(coordinate).min(3)).min(1),
  }),
]);
const eonetEvent = z.object({
  id: z.string(),
  title: z.string(),
  link: z.string().optional(),
  closed: z.string().nullable(),
  categories: z.array(z.object({ id: z.string() })),
  sources: z.array(z.object({ id: z.string(), url: z.string() })),
  geometry: z.array(z.unknown()),
});
const safeUrl = (s: string | undefined) => (s && /^https?:\/\//i.test(s) ? s : null);

/** One curated event. Polygon markers use the first actual boundary vertex, never a fabricated centroid. */
export function parseEonet(json: unknown): HazardEvent[] {
  const envelope = z.object({ events: z.array(z.unknown()) }).parse(json);
  const out: HazardEvent[] = [];
  for (const raw of envelope.events) {
    const parsed = eonetEvent.safeParse(raw);
    if (!parsed.success) continue;
    const e = parsed.data;
    const cat = e.categories.map((c) => EONET_MAP[c.id]).find((c) => c !== undefined);
    if (!cat) continue;
    const geoms = e.geometry
      .flatMap((g) => {
        const p = geometry.safeParse(g);
        return p.success ? [p.data] : [];
      })
      .sort((a, b) => a.date.localeCompare(b.date));
    const first = geoms[0],
      last = geoms.at(-1);
    if (!first || !last) continue;
    const point = last.type === "Point" ? last.coordinates : last.coordinates[0]?.[0];
    if (!point) continue;
    const ring = last.type === "Polygon" ? last.coordinates[0] : undefined;
    const stride = ring ? Math.max(1, Math.ceil(ring.length / 256)) : 1;
    const boundary = ring?.filter((_, i) => i % stride === 0 || i === ring.length - 1);
    out.push({
      id: e.id,
      category: cat,
      title: e.title,
      lat: point[1],
      lon: point[0],
      date: last.date,
      firstDate: first.date,
      observations: geoms.length,
      magnitude:
        last.magnitudeValue != null
          ? { value: last.magnitudeValue, unit: last.magnitudeUnit ?? "source units unspecified" }
          : null,
      depthKm: null,
      status: e.closed ? "closed" : "open",
      source: `NASA EONET · ${e.sources.map((s) => s.id).join(", ") || "unattributed"}`,
      sourceUrl: safeUrl(e.sources[0]?.url ?? e.link),
      country: null,
      extra: {
        ...(e.closed ? { "Source closure date": e.closed } : {}),
        ...(ring
          ? {
              "Location method": "First source polygon boundary vertex (not an event center)",
              "Boundary display": `Source outer ring simplified from ${ring.length} to ${boundary?.length ?? 0} vertices`,
            }
          : {}),
      },
      ...(boundary ? { boundary } : {}),
    });
  }
  return out;
}

const usgsEvent = z.object({
  id: z.string(),
  properties: z.object({
    mag: z.number().finite().nullable(),
    place: z.string().nullable(),
    time: z.number().finite(),
    updated: z.number().finite(),
    url: z.string(),
    alert: z.string().nullish(),
    tsunami: z.number().optional(),
    sig: z.number().optional(),
    magType: z.string().nullable(),
    type: z.literal("earthquake"),
  }),
  geometry: z.object({
    coordinates: z.tuple([
      z.number().min(-180).max(180),
      z.number().min(-90).max(90),
      z.number().finite(),
    ]),
  }),
});
export function parseUsgs(json: unknown): HazardEvent[] {
  const envelope = z.object({ features: z.array(z.unknown()) }).parse(json);
  return envelope.features.flatMap((raw) => {
    const parsed = usgsEvent.safeParse(raw);
    if (!parsed.success) return [];
    const f = parsed.data,
      p = f.properties;
    const [lon, lat, depth] = f.geometry.coordinates;
    const time = new Date(p.time),
      updated = new Date(p.updated);
    if (!Number.isFinite(time.getTime()) || !Number.isFinite(updated.getTime())) return [];
    const date = time.toISOString();
    const extra: Record<string, string> = { "Source updated": updated.toISOString() };
    if (p.sig != null) extra["USGS significance"] = String(p.sig);
    if (p.alert) extra["USGS PAGER alert"] = p.alert;
    if (p.tsunami) extra["USGS tsunami flag"] = "Flagged by USGS; not an official tsunami warning";
    return [
      {
        id: `usgs-${f.id}`,
        category: "earthquakes" as const,
        title: `M${p.mag ?? "?"} · ${p.place ?? "Location not provided"}`,
        lat,
        lon,
        date,
        firstDate: date,
        observations: 1,
        magnitude: p.mag != null ? { value: p.mag, unit: p.magType ?? "M" } : null,
        depthKm: depth,
        status: "recorded" as const,
        source: "USGS Earthquake Hazards Program",
        sourceUrl: safeUrl(p.url),
        country: null,
        extra,
      },
    ];
  });
}
