import { CATEGORIES, type Category, type HazardEvent } from "./types";

export function countByCategory(events: HazardEvent[]) {
  const m = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
  for (const e of events) m[e.category]++;
  return m;
}

export function countByCountry(events: HazardEvent[], top = 8) {
  const m = new Map<string, number>();
  for (const e of events) m.set(e.country ?? "Ocean / unassigned", (m.get(e.country ?? "Ocean / unassigned") ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, top);
}

/** Events per UTC day for the trailing `days`, keyed oldest → newest. */
export function dailySeries(events: HazardEvent[], days: number, end = new Date()) {
  const out: { date: string; count: number }[] = [];
  const idx = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 864e5).toISOString().slice(0, 10);
    idx.set(d, out.length);
    out.push({ date: d, count: 0 });
  }
  for (const e of events) {
    const i = idx.get(e.date.slice(0, 10));
    if (i !== undefined) out[i]!.count++;
  }
  return out;
}

/** Compare the latest half of the window with the earlier half. Returns null when either half is empty (insufficient). */
export function halfChange(events: HazardEvent[], days: number, end = new Date()) {
  const s = dailySeries(events, days, end);
  const h = Math.floor(s.length / 2);
  const a = s.slice(0, h).reduce((x, y) => x + y.count, 0);
  const b = s.slice(h).reduce((x, y) => x + y.count, 0);
  if (h < 3 || a === 0) return null;
  return { earlier: a, recent: b, ratio: b / a };
}

/** Nearest governorate capital (approximate assignment — not an official boundary test). */
export const OMAN_GOVERNORATES = [
  { name: "Muscat", lat: 23.588, lon: 58.383 },
  { name: "Dhofar", lat: 17.015, lon: 54.092 },
  { name: "Musandam", lat: 26.18, lon: 56.25 },
  { name: "Al Buraimi", lat: 24.25, lon: 55.79 },
  { name: "Ad Dakhiliyah", lat: 22.933, lon: 57.533 },
  { name: "North Al Batinah", lat: 24.347, lon: 56.709 },
  { name: "South Al Batinah", lat: 23.39, lon: 57.42 },
  { name: "South Ash Sharqiyah", lat: 22.567, lon: 59.529 },
  { name: "North Ash Sharqiyah", lat: 22.69, lon: 58.53 },
  { name: "Ad Dhahirah", lat: 23.225, lon: 56.515 },
  { name: "Al Wusta", lat: 19.96, lon: 56.27 },
] as const;

export function nearestGovernorate(lat: number, lon: number) {
  let best: string = OMAN_GOVERNORATES[0].name, bd = Infinity;
  for (const g of OMAN_GOVERNORATES) {
    const d = (g.lat - lat) ** 2 + ((g.lon - lon) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (d < bd) { bd = d; best = g.name; }
  }
  return best;
}
