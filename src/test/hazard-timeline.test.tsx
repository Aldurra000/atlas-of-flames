import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HazardTimeline } from "@/components/hazards/HazardTimeline";
import { useHazards } from "@/lib/hazards/store";
beforeEach(() => {
  vi.useFakeTimers();
  useHazards.setState({
    ...useHazards.getInitialState(),
    startDate: "2026-11-01",
    endDate: "2026-11-03",
    cursor: "2026-11-01",
    status: "ready",
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
describe("Disaster timeline playback", () => {
  it("advances real UTC dates, pauses and never generates a future date", () => {
    render(<HazardTimeline events={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Play event playback" }));
    act(() => vi.advanceTimersByTime(1100));
    expect(useHazards.getState().cursor).toBe("2026-11-02");
    fireEvent.click(screen.getByRole("button", { name: "Pause event playback" }));
    act(() => vi.advanceTimersByTime(2200));
    expect(useHazards.getState().cursor).toBe("2026-11-02");
    fireEvent.click(screen.getByRole("button", { name: "Play event playback" }));
    act(() => vi.advanceTimersByTime(3300));
    expect(useHazards.getState().cursor).toBe("2026-11-03");
    expect(screen.getByRole("button", { name: "Play event playback" })).toBeVisible();
  });
  it("supports previous and next day without stepping outside the range", () => {
    render(<HazardTimeline events={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Next event day" }));
    expect(useHazards.getState().cursor).toBe("2026-11-02");
    fireEvent.click(screen.getByRole("button", { name: "Previous event day" }));
    expect(useHazards.getState().cursor).toBe("2026-11-01");
    expect(screen.getByRole("button", { name: "Previous event day" })).toBeDisabled();
  });
});
