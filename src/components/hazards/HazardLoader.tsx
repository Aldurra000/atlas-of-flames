import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { fetchHazards } from "@/lib/hazards/hazards.functions";
import { useHazards } from "@/lib/hazards/store";
import { countryAt } from "@/lib/fire/geo";

/** Loads EONET + USGS events; keeps previous events when a reload fails. */
export function HazardLoader() {
  const days = useHazards((s) => s.days);
  const minMag = useHazards((s) => s.minMag);
  const nonce = useHazards((s) => s.nonce);
  const run = useServerFn(fetchHazards);
  useEffect(() => {
    let live = true;
    useHazards.getState().set({ status: "loading", error: null });
    run({ data: { days, minMag } })
      .then((r) => {
        if (!live) return;
        const events = r.events.map((e) => ({ ...e, country: countryAt(e.lat, e.lon) }));
        const failed = r.sources.filter((s) => !s.ok);
        useHazards.getState().set({
          events,
          sources: r.sources,
          fetchedAt: r.fetchedAt,
          status: failed.length === r.sources.length ? "error" : "ready",
          error: failed.length ? failed.map((f) => `${f.label}: ${f.error}`).join(" · ") : null,
        });
      })
      .catch((e: unknown) => live && useHazards.getState().set({ status: "error", error: e instanceof Error ? e.message : "Request failed" }));
    return () => { live = false; };
  }, [days, minMag, nonce, run]);
  return null;
}
