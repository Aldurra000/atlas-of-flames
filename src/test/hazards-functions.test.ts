import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    inputValidator: (validate: (d: unknown) => unknown) => ({
      handler: (fn: (args: { data: unknown }) => unknown) => (args: { data: unknown }) =>
        fn({ data: validate(args.data) }),
    }),
  }),
}));
import { fetchHazards } from "@/lib/hazards/hazards.functions";
const request = { startDate: "2026-11-01", endDate: "2026-11-30", minMag: 4.5 };
afterEach(() => vi.unstubAllGlobals());
describe("Public disaster feed honesty", () => {
  it("distinguishes successful zero reports from source unavailability", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify({ events: [] })))
        .mockResolvedValueOnce(new Response(JSON.stringify({ features: [] }))),
    );
    const result = await fetchHazards({ data: request });
    expect(result.events).toEqual([]);
    expect(result.sources.map((s) => s.ok)).toEqual([true, true]);
  });
  it.each([401, 429, 500])(
    "reports HTTP %i without substituting fake observations",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValueOnce(new Response("Rejected", { status }))
          .mockResolvedValueOnce(new Response(JSON.stringify({ features: [] }))),
      );
      const result = await fetchHazards({ data: request });
      expect(result.sources[0]?.ok).toBe(false);
      expect(result.sources[0]?.error).toContain(String(status));
      expect(result.sources[1]?.ok).toBe(true);
      expect(result.events).toEqual([]);
    },
  );
  it("rejects malformed response envelopes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Bad" }))),
    );
    const result = await fetchHazards({ data: request });
    expect(result.sources.every((s) => !s.ok)).toBe(true);
    expect(result.events).toEqual([]);
  });
  it("rejects ranges longer than 90 days", () => {
    expect(() => fetchHazards({ data: { ...request, startDate: "2026-01-01" } })).toThrow();
  });
  it("rejects invalid calendar dates", () => {
    expect(() => fetchHazards({ data: { ...request, startDate: "2026-11-31" } })).toThrow();
  });
  it("rejects future dates", () => {
    expect(() => fetchHazards({ data: { ...request, endDate: "2099-11-30" } })).toThrow();
  });
  it("rejects magnitudes below 2.5 rather than issuing unbounded requests", () => {
    expect(() => fetchHazards({ data: { ...request, minMag: 1 } })).toThrow();
  });
});
