import { ExternalLink, LocateFixed, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHazards } from "@/lib/hazards/store";
import { useFire } from "@/lib/fire/store";
import { CATEGORY_META } from "@/lib/hazards/types";
import { CategoryIcon } from "./CategoryIcon";

export function EventDrawer() {
  const selected = useHazards((s) => s.selected),
    set = useHazards((s) => s.set);
  if (!selected) return null;
  const e = selected;
  const rows = [
    ["Source identifier", e.id],
    ["Category", CATEGORY_META[e.category].label],
    ["Country", e.country ?? "Ocean / boundary unassigned"],
    ["Coordinates", `${e.lat.toFixed(4)}°, ${e.lon.toFixed(4)}°`],
    ["Latest observation (UTC)", e.date],
    ["First source observation", e.firstDate],
    [
      "Source status",
      e.status === "recorded" ? "Recorded earthquake (not ongoing-event status)" : e.status,
    ],
    ["Source observations", String(e.observations)],
    ...(e.magnitude
      ? [["Latest reported magnitude", `${e.magnitude.value} ${e.magnitude.unit}`]]
      : []),
    ...(e.depthKm !== null ? [["Depth", `${e.depthKm} km`]] : []),
    ...Object.entries(e.extra),
  ];
  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-label="Disaster event details"
      className="fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto border border-border bg-popover p-5 shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[26rem] sm:rounded-lg"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className={`hazard-${e.category} mb-1 flex items-center gap-2 text-xs font-semibold`}
          >
            <CategoryIcon category={e.category} className="size-4" />
            {CATEGORY_META[e.category].label}
          </div>
          <h2 className="break-words text-lg font-semibold">{e.title}</h2>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close event details"
          onClick={() => set({ selected: null })}
        >
          <X />
        </Button>
      </div>
      <dl className="text-xs">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-3 border-b border-border py-2"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words text-right font-mono">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">
        {e.source}. Point markers show the latest source position; polygon markers use a source
        boundary vertex. Outlines are simplified source boundaries, not independently verified
        impact areas. No casualty, exposure or future-risk estimate is inferred.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() =>
            useFire
              .getState()
              .set({ focus: { lat: e.lat, lon: e.lon, dist: 1.5 }, autoRotate: false })
          }
        >
          <LocateFixed />
          Locate on globe
        </Button>
        {e.sourceUrl && (
          <Button asChild variant="outline" size="sm">
            <a href={e.sourceUrl} target="_blank" rel="noreferrer">
              <ExternalLink />
              Official source record
            </a>
          </Button>
        )}
      </div>
    </aside>
  );
}
