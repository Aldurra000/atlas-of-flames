/** NATURAVISION multi-hazard event schema. Each event is one record from a named public source. */
export const CATEGORIES = ["wildfires", "floods", "storms", "earthquakes", "landslides", "drought"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_META: Record<Category, { label: string; color: string; sources: string }> = {
  wildfires: { label: "Wildfires", color: "#ff7a1a", sources: "NASA FIRMS detections + NASA EONET reported wildfire events" },
  floods: { label: "Floods", color: "#3aa0ff", sources: "NASA EONET (events curated from GDACS and other agencies)" },
  storms: { label: "Cyclones & Storms", color: "#b48cff", sources: "NASA EONET severe storms (JTWC, NOAA NHC, GDACS)" },
  earthquakes: { label: "Earthquakes", color: "#ffd23f", sources: "USGS Earthquake Hazards Program (FDSN event API)" },
  landslides: { label: "Landslides", color: "#c98b5a", sources: "NASA EONET landslide events" },
  drought: { label: "Drought", color: "#e0c070", sources: "NASA EONET drought events" },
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
  status: "open" | "closed";
  source: string;
  sourceUrl: string | null;
  country: string | null;
  extra: Record<string, string>;
}

export interface SourceStatus {
  id: string;
  label: string;
  ok: boolean;
  count: number;
  error: string | null;
  fetchedAt: string;
}
