import { TourId } from "@src/tours/types";
import { TOUR_REGISTRY } from "@src/tours/registry";

describe("Tour Registry", () => {
  it("has entries for all TourId values", () => {
    const registeredIds = TOUR_REGISTRY.map((t) => t.id);
    const allIds = Object.values(TourId);

    for (const id of allIds) {
      expect(registeredIds).toContain(id);
    }
  });

  it("every entry has valid fields", () => {
    for (const tour of TOUR_REGISTRY) {
      expect(tour.id).toBeDefined();
      expect(tour.roles.length).toBeGreaterThan(0);
      expect(tour.version).toBeGreaterThanOrEqual(1);
      expect(typeof tour.loader).toBe("function");
    }
  });

  it("has no duplicate tour IDs", () => {
    const ids = TOUR_REGISTRY.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every steps file loads and has valid steps", async () => {
    for (const tour of TOUR_REGISTRY) {
      const mod = await tour.loader();
      expect(Array.isArray(mod.steps)).toBe(true);
      expect(mod.steps.length).toBeGreaterThan(0);

      for (const step of mod.steps) {
        expect(step.element).toBeTruthy();
        expect(step.popover.title).toBeTruthy();
        expect(step.popover.description).toBeTruthy();
      }
    }
  });
});
