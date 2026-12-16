import { create } from "zustand";
import { todayUtc, addDays } from "@/lib/fire/dates";
import type { Category, HazardEvent, SourceStatus } from "./types";

interface HazardState {
  startDate: string;
  endDate: string;
  cursor: string;
  minMag: number;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  events: HazardEvent[];
  sources: SourceStatus[];
  fetchedAt: string | null;
  layers: Record<Category, boolean>;
  selected: HazardEvent | null;
  nonce: number;
  set: (p: Partial<HazardState>) => void;
  toggle: (c: Category) => void;
  reload: () => void;
}

export const useHazards = create<HazardState>((set) => ({
  startDate: addDays(todayUtc(), -29),
  endDate: todayUtc(),
  cursor: todayUtc(),
  minMag: 4.5,
  status: "idle",
  error: null,
  events: [],
  sources: [],
  fetchedAt: null,
  layers: {
    wildfires: true,
    floods: true,
    storms: true,
    earthquakes: true,
    landslides: true,
    drought: true,
  },
  selected: null,
  nonce: 0,
  set: (p) => set({ ...p, ...(p.startDate || p.endDate || p.cursor ? { selected: null } : {}) }),
  toggle: (c) => set((s) => ({ layers: { ...s.layers, [c]: !s.layers[c] }, selected: null })),
  reload: () => set((s) => ({ nonce: s.nonce + 1 })),
}));
