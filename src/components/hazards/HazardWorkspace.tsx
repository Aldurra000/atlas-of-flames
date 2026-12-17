import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, Globe2, Loader2, RefreshCw, Satellite, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlobePanel } from "@/components/fire/GlobePanel";
import { useFire } from "@/lib/fire/store";
import { countryNames } from "@/lib/fire/geo";
import { addDays, daysBetween, todayUtc } from "@/lib/fire/dates";
import {
  countByCategory,
  countByCountry,
  halfChange,
  OMAN_GOVERNORATES,
} from "@/lib/hazards/analytics";
import { filterEvents, useHazardView } from "@/lib/hazards/filter";
import { CATEGORIES, CATEGORY_META, type Category, type HazardEvent } from "@/lib/hazards/types";
import { useHazards } from "@/lib/hazards/store";
import { SOURCE_LABELS } from "@/lib/fire/types";
import { CategoryIcon } from "./CategoryIcon";
import { HazardTimeline } from "./HazardTimeline";
import { AiInsights } from "./AiInsights";

const LIMITATIONS: Record<Category, string> = {
  wildfires:
    "NASA FIRMS pixels are thermal anomalies, not unique fires. EONET wildfire reports and FIRMS detections are counted separately; they are not deduplicated.",
  earthquakes:
    "USGS events at the selected magnitude threshold. Magnitude and depth are measurements, not predictions or local impact estimates. Catalog revisions may change records.",
  floods:
    "Curated flood reports, not continuous inundation monitoring. No GPM precipitation grid or flood perimeter product is connected. No reports does not mean no flooding.",
  storms:
    "Curated storm events at their latest reported positions. No forecast track, wind-field grid or independent NOAA feed is connected. Consult the original agency record.",
  landslides:
    "Curated reported landslides only; reporting is incomplete. No terrain, rainfall threshold or susceptibility model is integrated.",
  drought:
    "Curated drought reports only. EONET may have no reports in this range. No vegetation stress, soil moisture or validated drought index is connected.",
};

export function HazardWorkspace({
  category,
  oman = false,
  history = false,
}: {
  category?: Category;
  oman?: boolean;
  history?: boolean;
}) {
  const [statusFilter, setStatusFilter] = useState("all"),
    [query, setQuery] = useState("");
  const view = useHazardView(category, oman ? "Oman" : undefined, statusFilter, query);
  const [draft, setDraft] = useState({ startDate: view.startDate, endDate: view.endDate });
  const [page, setPage] = useState(0);
  const names = useMemo(() => countryNames(), []);
  const counts = countByCategory(view.events),
    countries = countByCountry(view.events);
  const interval = daysBetween(view.startDate, view.cursor) + 1;
  const change = halfChange(
    view.events,
    Math.max(1, interval),
    new Date(`${view.cursor}T12:00:00Z`),
  );
  const rawEvents = useHazards((s) => s.events);
  const allForTimeline = useMemo(
    () =>
      filterEvents(
        rawEvents,
        view.layers,
        view.scope,
        view.startDate,
        view.endDate,
        category,
        statusFilter,
        query,
      ),
    [
      rawEvents,
      view.layers,
      view.scope,
      view.startDate,
      view.endDate,
      category,
      statusFilter,
      query,
    ],
  );
  const partial = view.sources.some((s) => !s.ok || s.truncated);
  const categorySource = category
    ? view.sources.find((s) => s.id === (category === "earthquakes" ? "usgs" : "eonet"))
    : undefined;
  const ready = view.status === "ready" && (!category || Boolean(categorySource?.ok));
  const total = view.events.length;
  const open = view.events.filter((e) => e.status === "open").length;
  const fireKind = view.ds?.kind === "demo" ? "SIMULATED" : view.ds ? "NASA FIRMS" : "Unavailable";
  const fireDescription =
    category && category !== "wildfires"
      ? "FIRMS is outside this selected disaster category; do not report its hidden count as an observation."
      : !view.layers.wildfires
        ? "The wildfire layer is disabled; do not infer absence of thermal detections."
        : view.ds
          ? `${fireKind}: ${view.fireRecords.length} filtered detections; product ${SOURCE_LABELS[view.ds.source]}, loaded dates ${view.ds.dates[0]} through ${view.ds.dates.at(-1)}; ${view.ds.missingDates.length} unavailable days. Count is not unique fires.`
          : "FIRMS not yet retrieved.";
  useEffect(() => {
    setPage(0);
    view.set({ selected: null });
  }, [category, view.scope, query, statusFilter, view.cursor]);
  useEffect(() => {
    if (oman)
      useFire
        .getState()
        .set({ country: "Oman", focus: { lat: 21, lon: 57, dist: 1.7 }, autoRotate: false });
  }, [oman]);
  const applyDates = () => {
    if (validRange) view.set({ ...draft, cursor: draft.endDate });
  };
  const validRange = Boolean(
    draft.startDate &&
    draft.endDate &&
    draft.endDate <= todayUtc() &&
    daysBetween(draft.startDate, draft.endDate) >= 0 &&
    daysBetween(draft.startDate, draft.endDate) <= 89,
  );
  const selectEvent = (e: HazardEvent) => {
    useFire
      .getState()
      .set({ selection: null, focus: { lat: e.lat, lon: e.lon, dist: 1.8 }, autoRotate: false });
    view.set({ selected: e });
  };
  const heading = oman
    ? "Oman Disaster Intelligence"
    : history
      ? "Disaster History Explorer"
      : category
        ? `${CATEGORY_META[category].label} Intelligence`
        : "Global Disaster Intelligence";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 font-mono text-[10px] uppercase text-primary">
            <Globe2 className="size-3" />
            NATURAVISION · {view.scope ?? "Global monitoring"}
          </div>
          <h1 className="text-xl font-bold sm:text-2xl">{heading}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            See the Planet. Understand the Risks. Explore the Future.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={view.status === "loading"}
          onClick={view.reload}
        >
          {view.status === "loading" ? <Loader2 className="animate-spin" /> : <RefreshCw />}Refresh
          disaster feeds
        </Button>
      </div>
      <nav
        aria-label="Disaster categories"
        className="flex flex-wrap gap-1 border-y border-border py-2"
      >
        <Button asChild variant={!category ? "secondary" : "ghost"} size="sm">
          <Link to="/">All disasters</Link>
        </Button>
        {CATEGORIES.map((c) => (
          <Button asChild key={c} variant={category === c ? "secondary" : "ghost"} size="sm">
            <Link to="/disasters/$category" params={{ category: c }}>
              <CategoryIcon category={c} className={`hazard-${c}`} />
              {CATEGORY_META[c].label}
            </Link>
          </Button>
        ))}
      </nav>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs text-muted-foreground">
          From (UTC)
          <input
            aria-label="Disaster start date"
            type="date"
            max={todayUtc()}
            value={draft.startDate}
            onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
            className="rounded border border-input bg-background px-2 py-1.5 text-foreground"
          />
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">
          To (UTC)
          <input
            aria-label="Disaster end date"
            type="date"
            max={todayUtc()}
            value={draft.endDate}
            onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
            className="rounded border border-input bg-background px-2 py-1.5 text-foreground"
          />
        </label>
        <Button size="sm" disabled={!validRange || view.status === "loading"} onClick={applyDates}>
          Load period
        </Button>
        <label className="grid gap-1 text-xs text-muted-foreground">
          Quick range
          <select
            aria-label="Disaster date range"
            value=""
            onChange={(e) => {
              const d = Number(e.target.value);
              if (!d) return;
              const endDate = todayUtc(),
                startDate = addDays(endDate, -(d - 1));
              setDraft({ startDate, endDate });
              view.set({ startDate, endDate, cursor: endDate });
            }}
            className="rounded border border-input bg-background px-2 py-1.5 text-foreground"
          >
            <option value="">Choose…</option>
            {[7, 30, 90].map((d) => (
              <option key={d} value={d}>
                Last {d} days
              </option>
            ))}
          </select>
        </label>
        {!oman && (
          <label className="grid gap-1 text-xs text-muted-foreground">
            Country
            <select
              aria-label="Disaster country"
              value={view.scope ?? ""}
              onChange={(e) => useFire.getState().set({ country: e.target.value || null })}
              className="max-w-48 rounded border border-input bg-background px-2 py-1.5 text-foreground"
            >
              <option value="">All countries</option>
              {names.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        )}
        {category === "earthquakes" || !category ? (
          <label className="grid gap-1 text-xs text-muted-foreground">
            USGS minimum magnitude
            <select
              aria-label="Minimum earthquake magnitude"
              value={view.minMag}
              onChange={(e) => view.set({ minMag: Number(e.target.value) })}
              className="rounded border border-input bg-background px-2 py-1.5 text-foreground"
            >
              {[2.5, 3.5, 4.5, 5.5, 6.5].map((m) => (
                <option key={m} value={m}>
                  M{m}+
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {!validRange && (
        <p role="alert" className="text-xs text-destructive">
          Choose a valid range of 1–90 days ending today or earlier.
        </p>
      )}
      <div
        aria-live="polite"
        className="flex flex-wrap gap-x-5 gap-y-1 border-y border-border py-2 font-mono text-[10px] text-muted-foreground"
      >
        {view.sources.map((s) => (
          <span key={s.id} className={s.ok ? "" : "text-destructive"}>
            {s.ok ? "RETRIEVED" : "UNAVAILABLE"} · {s.label} · {s.count} validated / {s.returned}{" "}
            returned{s.truncated ? " · CAPPED / INCOMPLETE" : ""}
          </span>
        ))}
        <span>
          {view.fetchedAt && `Last retrieval ${view.fetchedAt.replace("T", " ").slice(0, 19)} UTC`}
        </span>
        {view.status === "loading" && (
          <span className="flex items-center gap-1">
            <Loader2 className="size-3 animate-spin" />
            Loading sources…
          </span>
        )}
      </div>
      {view.error && (
        <p role="alert" className="border-l-2 border-destructive pl-3 text-xs text-destructive">
          {view.error}{" "}
          {partial
            ? "Totals include successful feeds only."
            : "No real-time availability is implied."}
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 border-b border-border pb-4 lg:grid-cols-4">
        <Metric
          label="Reported events"
          value={ready ? total.toLocaleString() : "—"}
          note={`${partial ? "Partial feed total" : "Retrieved EONET + USGS records"}; FIRMS pixels excluded`}
        />
        <Metric
          label="Open reported events"
          value={ready ? open.toLocaleString() : "—"}
          note="Source says open; earthquakes have no ongoing status"
        />
        <Metric
          label="Countries with reports"
          value={
            ready ? String(new Set(view.events.map((e) => e.country).filter(Boolean)).size) : "—"
          }
          note="Natural Earth boundary assignment; ocean events excluded"
        />
        <Metric
          label={view.ds?.kind === "demo" ? "SIMULATED fire pixels" : "FIRMS thermal detections"}
          value={view.ds ? view.fireRecords.length.toLocaleString() : "—"}
          note="Filtered to these dates; not unique disaster events"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Globe layers">
            {CATEGORIES.filter((c) => !category || c === category).map((c) => (
              <label key={c} className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={view.layers[c]}
                  onChange={() => view.toggle(c)}
                  aria-label={`${CATEGORY_META[c].label} layer`}
                />
                <CategoryIcon category={c} className={`hazard-${c} size-3.5`} />
                {CATEGORY_META[c].label}
                <span className="font-mono text-muted-foreground">{counts[c]}</span>
              </label>
            ))}
          </div>
          <GlobePanel
            events={view.events}
            fireRecords={view.fireRecords}
            className="h-[58vh] min-h-[380px]"
          />
          <HazardTimeline events={allForTimeline} />
          {oman && <OmanNavigator />}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
            <h2 className="text-sm font-semibold">Recent observations · {total} reports</h2>
            <div className="flex flex-wrap gap-2">
              <label className="flex items-center gap-1.5 rounded border border-input px-2">
                <Search className="size-3 text-muted-foreground" />
                <input
                  aria-label="Search disaster events"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search events"
                  className="w-36 bg-transparent py-1.5 text-xs"
                />
              </label>
              {category !== "earthquakes" && (
                <select
                  aria-label="Event source status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded border border-input bg-background px-2 text-xs"
                >
                  <option value="all">All statuses</option>
                  <option value="open">Open reports</option>
                  <option value="closed">Closed reports</option>
                </select>
              )}
            </div>
          </div>
          <ul className="divide-y divide-border">
            {view.events.slice(page * 15, page * 15 + 15).map((e) => (
              <li key={e.id}>
                <Button
                  variant="ghost"
                  className="h-auto w-full justify-start gap-3 whitespace-normal rounded-none px-1 py-3 text-left"
                  onClick={() => selectEvent(e)}
                >
                  <CategoryIcon
                    category={e.category}
                    className={`hazard-${e.category} size-5 shrink-0`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-xs font-medium">{e.title}</span>
                    <span className="block text-[10px] text-muted-foreground">
                      {e.country ?? "Ocean / unassigned"} · {e.date.slice(0, 16).replace("T", " ")}{" "}
                      UTC · {e.source}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {e.magnitude ? `${e.magnitude.value} ${e.magnitude.unit}` : e.status}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
          {!total && (
            <p className="py-4 text-sm text-muted-foreground">
              {view.status === "loading"
                ? "Retrieving disaster reports…"
                : view.status === "error" || (categorySource && !categorySource.ok)
                  ? "Reports unavailable. Refresh to retry."
                  : "No retrieved reports match this category, location and period. This is not evidence that no disaster occurred."}
            </p>
          )}
          {total > 15 && (
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <span className="text-xs text-muted-foreground">
                {page + 1} / {Math.ceil(total / 15)}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={(page + 1) * 15 >= total}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
          {category === "wildfires" && (
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <Link to="/explorer">NASA FIRMS fire explorer</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/history">MODIS / VIIRS archive</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/warning">Fire Alert Center</Link>
              </Button>
            </div>
          )}
        </div>
        <aside className="min-w-0 space-y-4">
          <section className="border-b border-border pb-4">
            <h2 className="mb-3 text-sm font-semibold">Disaster distribution</h2>
            {CATEGORIES.map((c) => (
              <div key={c} className="mb-2 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <CategoryIcon category={c} className={`hazard-${c} size-3.5`} />
                  {CATEGORY_META[c].label}
                </span>
                <span className="font-mono">{ready ? counts[c] : "—"}</span>
              </div>
            ))}
            <p className="text-[10px] text-muted-foreground">
              Reported events, not a complete disaster census.
            </p>
          </section>
          <section className="border-b border-border pb-4">
            <h2 className="mb-2 text-sm font-semibold">Geographic distribution</h2>
            {countries.map(([c, n]) => (
              <div key={c} className="flex justify-between py-1 text-xs">
                <span>{c}</span>
                <span className="font-mono">{n}</span>
              </div>
            ))}
            {!countries.length && (
              <p className="text-xs text-muted-foreground">
                No retrieved reports for this selection.
              </p>
            )}
          </section>
          <section className="border-b border-border pb-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Activity className="size-4 text-primary" />
              Period comparison
            </h2>
            <p className="mt-2 text-xs text-muted-foreground">
              {change
                ? `${change.recent} reports in the later half vs ${change.earlier} in the earlier half (${change.ratio.toFixed(2)}×). Reporting changes and unequal half lengths may affect comparisons.`
                : "Insufficient earlier reports for a meaningful comparison."}
            </p>
            <p className="mt-2 text-[10px] text-muted-foreground">
              Descriptive counts only; not a seasonal baseline or forecast.
            </p>
          </section>
          <AiInsights
            disabled={!ready || (!view.events.length && !view.fireRecords.length)}
            evidence={{
              scope: `${view.scope ?? "Global"}; category ${category ?? "enabled layers"}; source-status filter ${statusFilter}; search ${query || "none"}`,
              period: `${view.startDate} through ${view.cursor} UTC`,
              categoryCounts: Object.fromEntries(
                CATEGORIES.filter((c) => view.layers[c] && (!category || c === category)).map(
                  (c) => [c, counts[c]],
                ),
              ),
              topLocations: countries,
              change: change
                ? `Earlier half vs later half of ${view.startDate} through ${view.cursor}: ${JSON.stringify(change)}. Unequal half lengths are possible.`
                : "Insufficient earlier reports",
              notable: view.events
                .slice(0, 8)
                .map(
                  (e) => `${e.title}; ${e.country ?? "unassigned"}; ${e.date}; source ${e.source}`,
                ),
              fire: fireDescription,
              sources: view.sources.map(
                (s) =>
                  `${s.label}: ${s.ok ? "retrieved" : "UNAVAILABLE"}; ${s.truncated ? "INCOMPLETE CAPPED" : ""}`,
              ),
              question: "",
            }}
          />
          <section className="border-t border-border pt-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Satellite className="size-4 text-primary" />
              Sources & limitations
            </h2>
            <p className="mt-2 text-xs text-muted-foreground">
              {category
                ? CATEGORY_META[category].sources
                : "NASA EONET curated events, USGS earthquake catalog and separate NASA FIRMS thermal detections."}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {category
                ? LIMITATIONS[category]
                : "Not all disasters are reported. No precipitation, vegetation-stress, terrain or global official-warning feed is integrated. AI interprets observations; it does not predict disasters."}
            </p>
            <p className="mt-2 text-[10px] text-muted-foreground">{fireDescription}</p>
            <Link to="/methodology" className="mt-2 inline-block text-xs text-primary">
              Full methodology →
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div title={note}>
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="my-1 font-mono text-2xl font-semibold">{value}</div>
      <div className="text-[10px] text-muted-foreground">{note}</div>
    </div>
  );
}
function OmanNavigator() {
  return (
    <section className="border-y border-border py-3">
      <h2 className="mb-2 text-sm font-semibold">Oman · Governorate navigation</h2>
      <div className="flex flex-wrap gap-1">
        {OMAN_GOVERNORATES.map((g) => (
          <Button
            key={g.name}
            variant="ghost"
            size="sm"
            onClick={() =>
              useFire
                .getState()
                .set({ focus: { lat: g.lat, lon: g.lon, dist: 1.3 }, autoRotate: false })
            }
          >
            {g.name}
          </Button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Camera centers are approximate governorate-capital locations, not administrative boundaries.
        Reports remain country-filtered; governorate totals and full real-time coverage are not
        available.
      </p>
      <Link to="/warning" className="mt-2 inline-block text-xs text-primary">
        Verified Oman emergency directory →
      </Link>
    </section>
  );
}
