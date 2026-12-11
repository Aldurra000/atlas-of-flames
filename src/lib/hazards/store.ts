import { create } from "zustand";
import type { Category, HazardEvent, SourceStatus } from "./types";

interface HazardState {
  days: number;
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
  days: 30,
  minMag: 4.5,
  status: "idle",
  error: null,
  events: [],
  sources: [],
  fetchedAt: null,
  layers: { wildfires: true, floods: true, storms: true, earthquakes: true, landslides: true, drought: true },
  selected: null,
  nonce: 0,
  set: (p) => set(p),
  toggle: (c) => set((s) => ({ layers: { ...s.layers, [c]: !s.layers[c] } })),
  reload: () => set((s) => ({ nonce: s.nonce + 1 })),
}));
