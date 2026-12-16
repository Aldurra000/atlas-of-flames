import { describe, expect, it } from "vitest";
import { parseEonet, parseUsgs } from "@/lib/hazards/parse";
import { filterEvents } from "@/lib/hazards/filter";
import { countByCategory, countByCountry, dailySeries, halfChange } from "@/lib/hazards/analytics";
import { useHazards } from "@/lib/hazards/store";
import type { HazardEvent } from "@/lib/hazards/types";

const eonet = (category: string, id = "EONET_test") => ({
  id,
  title: "Test source event",
  closed: null,
  categories: [{ id: category }],
  sources: [{ id: "GDACS", url: "https://www.gdacs.org/" }],
  geometry: [
    {
      date: "2026-11-10T12:00:00Z",
      type: "Point",
      coordinates: [58.3, 23.5],
      magnitudeValue: 40,
      magnitudeUnit: "hectare",
    },
    {
      date: "2026-11-11T12:00:00Z",
      type: "Point",
      coordinates: [58.4, 23.6],
      magnitudeValue: 50,
      magnitudeUnit: "hectare",
    },
  ],
});
const quake = {
  id: "us-test",
  properties: {
    mag: 5.1,
    magType: "mb",
    place: "Source location",
    time: Date.parse("2026-11-11T12:00:00Z"),
    updated: Date.parse("2026-11-12T12:00:00Z"),
    url: "https://earthquake.usgs.gov/earthquakes/eventpage/test",
    alert: null,
    tsunami: 0,
    sig: 300,
    type: "earthquake",
  },
  geometry: { coordinates: [58, 23, 12.5] },
};
function event(overrides: Partial<HazardEvent> = {}): HazardEvent {
  const base = parseEonet({ events: [eonet("floods")] })[0];
  if (!base) throw new Error("Fixture normalization failed");
  return { ...base, country: "Oman", ...overrides };
}

describe("Multi-hazard normalization", () => {
  it.each([
    ["wildfires", "wildfires"],
    ["floods", "floods"],
    ["severeStorms", "storms"],
    ["landslides", "landslides"],
    ["drought", "drought"],
  ])("normalizes %s into the dedicated %s category", (source, category) => {
    expect(parseEonet({ events: [eonet(source)] })[0]?.category).toBe(category);
  });
  it("keeps one curated event and its latest exact coordinates rather than inventing positions", () => {
    const records = parseEonet({ events: [eonet("severeStorms")] });
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      lat: 23.6,
      lon: 58.4,
      date: "2026-11-11T12:00:00Z",
      firstDate: "2026-11-10T12:00:00Z",
      observations: 2,
      magnitude: { value: 50, unit: "hectare" },
    });
  });
  it("rejects invalid polygons and locations instead of fabricating centroids", () => {
    const raw = {
      ...eonet("floods"),
      geometry: [
        { date: "2026-11-11T12:00:00Z", type: "Polygon", coordinates: [[[58, 23]]] },
        { date: "2026-11-11T12:00:00Z", type: "Point", coordinates: [58, 123] },
      ],
    };
    expect(parseEonet({ events: [raw] })).toEqual([]);
  });
  it("supports polygon-only flood reports using actual boundary coordinates", () => {
    const raw = {
      ...eonet("floods"),
      geometry: [
        {
          date: "2026-11-11T12:00:00Z",
          type: "Polygon",
          coordinates: [
            [
              [58, 23],
              [59, 23],
              [59, 24],
              [58, 23],
            ],
          ],
        },
      ],
    };
    expect(parseEonet({ events: [raw] })[0]).toMatchObject({
      category: "floods",
      lat: 23,
      lon: 58,
      boundary: [
        [58, 23],
        [59, 23],
        [59, 24],
        [58, 23],
      ],
      extra: { "Location method": "First source polygon boundary vertex (not an event center)" },
    });
  });
  it("rejects invalid feed envelopes instead of treating them as successful zero-event days", () => {
    expect(() => parseEonet({ error: "Rejected" })).toThrow();
    expect(() => parseUsgs({ error: "Rejected" })).toThrow();
  });
  it("preserves earthquake magnitude, depth, date and source without an ongoing-event claim", () => {
    expect(parseUsgs({ features: [quake] })[0]).toMatchObject({
      category: "earthquakes",
      lat: 23,
      lon: 58,
      magnitude: { value: 5.1, unit: "mb" },
      depthKm: 12.5,
      date: "2026-11-11T12:00:00.000Z",
      status: "recorded",
    });
  });
  it("does not expose unsafe source URL protocols", () => {
    expect(
      parseEonet({
        events: [{ ...eonet("floods"), sources: [{ id: "bad", url: "javascript:alert(1)" }] }],
      })[0]?.sourceUrl,
    ).toBeNull();
  });
});

describe("Shared disaster filtering and statistics", () => {
  const layers = useHazards.getState().layers;
  it("applies category, country, date and source-status filters to the same records", () => {
    const events = [
      event(),
      event({ id: "quake", category: "earthquakes" }),
      event({ id: "other", country: "India" }),
      event({ id: "older", date: "2026-10-01T00:00:00Z" }),
      event({ id: "closed", status: "closed" }),
    ];
    expect(
      filterEvents(events, layers, "Oman", "2026-11-01", "2026-11-12", "floods", "open").map(
        (e) => e.id,
      ),
    ).toEqual(["EONET_test"]);
  });
  it("disabling a layer removes its events from all derived statistics", () => {
    const filtered = filterEvents(
      [event()],
      { ...layers, floods: false },
      null,
      "2026-11-01",
      "2026-11-12",
    );
    expect(countByCategory(filtered).floods).toBe(0);
    expect(countByCountry(filtered)).toEqual([]);
  });
  it("does not count FIRMS pixel observations as curated disaster events", () => {
    expect(
      countByCategory([event(), event({ id: "two", observations: 20, category: "wildfires" })]),
    ).toMatchObject({ floods: 1, wildfires: 1, earthquakes: 0 });
  });
  it("timeline uses observed dates and never interpolates future events", () => {
    const series = dailySeries([event()], 3, new Date("2026-11-12T12:00:00Z"));
    expect(series).toEqual([
      { date: "2026-11-10", count: 0 },
      { date: "2026-11-11", count: 1 },
      { date: "2026-11-12", count: 0 },
    ]);
  });
  it("does not calculate a comparison without earlier reports", () => {
    expect(halfChange([event()], 10, new Date("2026-11-12T12:00:00Z"))).toBeNull();
  });
  it("counts source events once when comparing historical periods", () => {
    const events = [
      event({ date: "2026-11-04T00:00:00Z" }),
      event(),
      event({ id: "second", date: "2026-11-12T00:00:00Z" }),
    ];
    expect(halfChange(events, 10, new Date("2026-11-12T12:00:00Z"))).toEqual({
      earlier: 1,
      recent: 2,
      ratio: 2,
    });
  });
});
