import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { fetchHazards } from "@/lib/hazards/hazards.functions";
import { useHazards } from "@/lib/hazards/store";
import { countryAt } from "@/lib/fire/geo";

export function HazardLoader() {
  const startDate = useHazards((s) => s.startDate),
    endDate = useHazards((s) => s.endDate);
  const minMag = useHazards((s) => s.minMag),
    nonce = useHazards((s) => s.nonce);
  const run = useServerFn(fetchHazards);
  useEffect(() => {
    let active = true;
    // A changed query never presents an older range as the requested dataset.
    useHazards
      .getState()
      .set({ status: "loading", error: null, events: [], sources: [], selected: null });
    run({ data: { startDate, endDate, minMag } })
      .then((r) => {
        if (!active) return;
        const events = r.events.map((e) => ({ ...e, country: countryAt(e.lat, e.lon) }));
        const failed = r.sources.filter((s) => !s.ok);
        useHazards
          .getState()
          .set({
            events,
            sources: r.sources,
            fetchedAt: r.fetchedAt,
            status: failed.length === r.sources.length ? "error" : "ready",
            error: failed.length ? failed.map((f) => `${f.label}: ${f.error}`).join(" · ") : null,
          });
      })
      .catch(
        () =>
          active &&
          useHazards
            .getState()
            .set({
              status: "error",
              error:
                "Disaster feeds unavailable. Refresh to retry; no sample events have been substituted.",
            }),
      );
    return () => {
      active = false;
    };
  }, [startDate, endDate, minMag, nonce, run]);
  return null;
}
