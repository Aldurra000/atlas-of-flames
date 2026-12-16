/** NATURAVISION multi-hazard event schema. Each event is one record from a named public source. */
export const CATEGORIES = [
  "wildfires",
  "floods",
  "storms",
  "earthquakes",
  "landslides",
  "drought",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_META: Record<Category, { label: string; token: string; sources: string }> = {
  wildfires: {
    label: "Wildfires",
    token: "--hazard-wildfires",
    sources: "NASA FIRMS detections + NASA EONET reported wildfire events",
  },
  floods: {
    label: "Floods",
    token: "--hazard-floods",
    sources: "NASA EONET (events curated from GDACS and other agencies)",
  },
  storms: {
    label: "Cyclones & Storms",
    token: "--hazard-storms",
    sources: "NASA EONET severe storms (JTWC, NOAA NHC, GDACS)",
  },
  earthquakes: {
    label: "Earthquakes",
    token: "--hazard-earthquakes",
    sources: "USGS Earthquake Hazards Program (FDSN event API)",
  },
  landslides: {
    label: "Landslides",
    token: "--hazard-landslides",
    sources: "NASA EONET landslide events",
  },
  drought: { label: "Drought", token: "--hazard-drought", sources: "NASA EONET drought events" },
};

export interface HazardEvent {
  id: string;
  category: Category;
  title: string;
  lat: number;
  lon: number;
  /** ISO timestamp of the latest observation */
  date: string;
  firstDate: string;
  observations: number;
  magnitude: { value: number; unit: string } | null;
  depthKm: number | null;
  status: "open" | "closed" | "recorded";
  source: string;
  sourceUrl: string | null;
  country: string | null;
  extra: Record<string, string>;
  /** Simplified source outer ring for display; not an independent flood measurement. */
  boundary?: [number, number][];
}

export interface SourceStatus {
  id: string;
  label: string;
  ok: boolean;
  count: number;
  error: string | null;
  fetchedAt: string;
  returned: number;
  truncated: boolean;
}
