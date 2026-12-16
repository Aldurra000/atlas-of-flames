import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { parseEonet, parseUsgs } from "./parse";
import { daysBetween, todayUtc } from "@/lib/fire/dates";
import type { HazardEvent, SourceStatus } from "./types";

const hazardRequest = z
  .object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((s) => {
        const date = new Date(`${s}T00:00:00Z`);
        return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === s;
      }, "Invalid calendar date"),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((s) => {
        const date = new Date(`${s}T00:00:00Z`);
        return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === s;
      }, "Invalid calendar date"),
    minMag: z.number().finite().min(2.5).max(7),
  })
  .refine(
    (d) =>
      Number.isFinite(daysBetween(d.startDate, d.endDate)) &&
      daysBetween(d.startDate, d.endDate) >= 0 &&
      daysBetween(d.startDate, d.endDate) <= 89 &&
      d.endDate <= todayUtc(),
    "Choose a past or current range of 1–90 days.",
  );

async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(45000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}${r.status === 429 ? " (rate limited)" : ""}`);
  return r.json();
}

/** Public keyless feeds. Per-source failure and response caps remain explicit. */
export const fetchHazards = createServerFn({ method: "POST" })
  .inputValidator((d: z.input<typeof hazardRequest>) => hazardRequest.parse(d))
  .handler(async ({ data }) => {
    const now = new Date().toISOString();
    const events: HazardEvent[] = [],
      sources: SourceStatus[] = [];
    const jobs = [
      {
        id: "eonet",
        label: "NASA EONET v3",
        key: "events",
        parse: parseEonet,
        url: `https://eonet.gsfc.nasa.gov/api/v3/events?status=all&start=${data.startDate}&end=${data.endDate}&category=wildfires,floods,severeStorms,landslides,drought`,
      },
      {
        id: "usgs",
        label: `USGS earthquakes M${data.minMag}+`,
        key: "features",
        parse: parseUsgs,
        url: `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${data.startDate}&endtime=${data.endDate}T23:59:59&minmagnitude=${data.minMag}&orderby=time&limit=5000`,
      },
    ];
    const results = await Promise.allSettled(
      jobs.map(async (job) => {
        const json = await getJson(job.url);
        const ev = job.parse(json);
        const obj = json as Record<string, unknown>;
        const raw = obj[job.key];
        const returned = Array.isArray(raw) ? raw.length : 0;
        return { ev, returned };
      }),
    );
    for (const [i, result] of results.entries()) {
      const job = jobs[i];
      if (!job) continue;
      if (result.status === "fulfilled") {
        events.push(...result.value.ev);
        sources.push({
          id: job.id,
          label: job.label,
          ok: true,
          count: result.value.ev.length,
          returned: result.value.returned,
          truncated: job.id === "usgs" && result.value.returned >= 5000,
          error: null,
          fetchedAt: now,
        });
      } else {
        sources.push({
          id: job.id,
          label: job.label,
          ok: false,
          count: 0,
          returned: 0,
          truncated: false,
          error:
            result.reason instanceof Error && /^HTTP \d/.test(result.reason.message)
              ? result.reason.message
              : "Feed unavailable or invalid response. Try refreshing.",
          fetchedAt: now,
        });
      }
    }
    return { events, sources, fetchedAt: now };
  });
