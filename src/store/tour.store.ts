import { create } from "zustand";
import { TourId } from "@src/tours/types";

interface TourState {
  activeTourId: TourId | null;
  setActiveTour: (id: TourId | null) => void;
}

export const useTourStore = create<TourState>((set) => ({
  activeTourId: null,
  setActiveTour: (id) => set({ activeTourId: id }),
}));
