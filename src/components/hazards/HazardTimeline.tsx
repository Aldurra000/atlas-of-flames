import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useHazards } from "@/lib/hazards/store";
import { dateRange } from "@/lib/fire/dates";
import type { HazardEvent } from "@/lib/hazards/types";

export function HazardTimeline({ events }: { events: HazardEvent[] }) {
  const { startDate, endDate, cursor, set, status } = useHazards();
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const dates = useMemo(() => dateRange(startDate, endDate), [startDate, endDate]);
  const index = Math.max(0, dates.indexOf(cursor));
  const counts = useMemo(
    () => dates.map((date) => events.filter((e) => e.date.slice(0, 10) === date).length),
    [dates, events],
  );
  const max = Math.max(1, ...counts);
  const go = (i: number) => {
    const d = dates[Math.max(0, Math.min(dates.length - 1, i))];
    if (d) set({ cursor: d });
  };
  useEffect(() => {
    setPlaying(false);
  }, [startDate, endDate]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const current = useHazards.getState();
      const i = dates.indexOf(current.cursor);
      const next = dates[i + 1];
      if (!next) setPlaying(false);
      else current.set({ cursor: next });
    }, 1100 / speed);
    return () => clearInterval(timer);
  }, [playing, dates, speed]);
  return (
    <section className="border-y border-border bg-card/40 px-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            title="Previous event day"
            aria-label="Previous event day"
            disabled={index === 0}
            onClick={() => go(index - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={playing ? "Pause event playback" : "Play event playback"}
            disabled={status !== "ready"}
            onClick={() => {
              if (!playing && index === dates.length - 1) go(0);
              setPlaying(!playing);
            }}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Next event day"
            aria-label="Next event day"
            disabled={index === dates.length - 1}
            onClick={() => go(index + 1)}
          >
            <ChevronRight />
          </Button>
          <span className="font-mono text-xs">Through {cursor} UTC</span>
        </div>
        <label className="text-xs text-muted-foreground">
          Speed{" "}
          <select
            aria-label="Event playback speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="rounded border border-input bg-background px-2 py-1"
          >
            {[1, 2, 5].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </label>
      </div>
      <div
        className="my-2 flex h-10 items-end gap-px"
        role="img"
        aria-label="Latest event observations per day"
      >
        {counts.map((n, i) => (
          <div
            key={dates[i]}
            className="flex h-full min-w-0 flex-1 flex-col justify-end"
            title={`${dates[i]}: ${n} reported events`}
          >
            <svg viewBox="0 0 10 40" preserveAspectRatio="none" className="h-full w-full">
              <rect
                x="0"
                y={40 - Math.max(1, (n / max) * 40)}
                width="10"
                height={Math.max(1, (n / max) * 40)}
                fill={i <= index ? "var(--primary)" : "var(--bar)"}
              />
            </svg>
          </div>
        ))}
      </div>
      <Slider
        aria-label="Disaster date timeline"
        value={[index]}
        min={0}
        max={Math.max(1, dates.length - 1)}
        step={1}
        onValueChange={(v) => go(v[0] ?? 0)}
      />
      <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground">
        <span>{startDate}</span>
        <span>{endDate}</span>
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">
        Cumulative events by latest observation date. Empty bars mean no retrieved reports, not
        absence of disasters; incomplete feeds are identified above.
      </p>
    </section>
  );
}
