import { createServerFn } from "@tanstack/react-start";
import { parseEonet, parseUsgs } from "./parse";
import type { HazardEvent, SourceStatus } from "./types";

async function getJson(url: string) {
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`HTTP ${r.status}${r.status === 429 ? " (rate limited)" : ""}`);
  return r.json();
}

/** Public, keyless feeds: NASA EONET v3 and USGS FDSN. Failures are reported per source, never replaced. */
export const fetchHazards = createServerFn({ method: "POST" })
  .inputValidator((d: { days: number; minMag: number }) => ({
    days: Math.max(1, Math.min(90, Math.round(Number(d.days) || 30))),
    minMag: Math.max(2.5, Math.min(7, Number(d.minMag) || 4.5)),
  }))
  .handler(async ({ data }) => {
    const now = new Date().toISOString();
    const start = new Date(Date.now() - data.days * 864e5).toISOString().slice(0, 10);
    const events: HazardEvent[] = [];
    const sources: SourceStatus[] = [];
    const [eonet, usgs] = await Promise.allSettled([
      getJson(`https://eonet.gsfc.nasa.gov/api/v3/events?status=all&days=${data.days}&category=wildfires,floods,severeStorms,landslides,drought`),
      getJson(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${start}&minmagnitude=${data.minMag}&orderby=time&limit=5000`),
    ]);
    if (eonet.status === "fulfilled") {
      const ev = parseEonet(eonet.value);
      events.push(...ev);
      sources.push({ id: "eonet", label: "NASA EONET v3", ok: true, count: ev.length, error: null, fetchedAt: now });
    } else sources.push({ id: "eonet", label: "NASA EONET v3", ok: false, count: 0, error: String(eonet.reason?.message ?? eonet.reason), fetchedAt: now });
    if (usgs.status === "fulfilled") {
      const ev = parseUsgs(usgs.value);
      events.push(...ev);
      sources.push({ id: "usgs", label: `USGS earthquakes M${data.minMag}+`, ok: true, count: ev.length, error: null, fetchedAt: now });
    } else sources.push({ id: "usgs", label: "USGS earthquakes", ok: false, count: 0, error: String(usgs.reason?.message ?? usgs.reason), fetchedAt: now });
    return { events, sources, days: data.days, minMag: data.minMag, fetchedAt: now };
  });
