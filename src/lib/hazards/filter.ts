import { useMemo } from "react";
import { useFire, passesFilters } from "@/lib/fire/store";
import { useHazards } from "./store";
import type { Category, HazardEvent } from "./types";

export function filterEvents(
  events: HazardEvent[],
  layers: Record<Category, boolean>,
  country: string | null,
  start: string,
  end: string,
  category?: Category,
  status = "all",
  query = "",
) {
  const q = query.trim().toLowerCase();
  return events
    .filter(
      (e) =>
        layers[e.category] &&
        (!category || e.category === category) &&
        (!country || e.country === country) &&
        e.date.slice(0, 10) >= start &&
        e.date.slice(0, 10) <= end &&
        (status === "all" || e.status === status) &&
        (!q || `${e.title} ${e.country ?? ""}`.toLowerCase().includes(q)),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function useHazardView(category?: Category, scope?: string, status = "all", query = "") {
  const s = useHazards();
  const country = useFire((f) => f.country),
    ds = useFire((f) => f.data?.ds),
    filters = useFire((f) => f.filters);
  const selectedCountry = scope ?? country;
  const events = useMemo(
    () =>
      filterEvents(
        s.events,
        s.layers,
        selectedCountry,
        s.startDate,
        s.cursor,
        category,
        status,
        query,
      ),
    [s.events, s.layers, s.startDate, s.cursor, selectedCountry, category, status, query],
  );
  const fireRecords = useMemo(
    () =>
      !s.layers.wildfires || (category && category !== "wildfires")
        ? []
        : (ds?.records ?? []).filter(
            (r) =>
              r.date >= s.startDate &&
              r.date <= s.cursor &&
              (!selectedCountry || r.country === selectedCountry) &&
              passesFilters(r, filters),
          ),
    [ds, s.layers.wildfires, s.startDate, s.cursor, category, selectedCountry, filters],
  );
  return { ...s, events, fireRecords, scope: selectedCountry, ds };
}
