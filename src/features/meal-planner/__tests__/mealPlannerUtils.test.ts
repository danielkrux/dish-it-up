import type { MealPlan } from "../mealPlanner.types";
import {
  formatWeekRange,
  getWeekDates,
  getWeekRecipeIds,
  parseDateKey,
  shiftWeek,
  toDateKey,
} from "../mealPlanner.utils";

function makePlan(id: string, date: string, recipeId: string | null, note: string | null = null): MealPlan {
  return {
    id,
    date,
    recipeId,
    note,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    recipe: null,
  };
}

describe("mealPlanner utils", () => {
  it("parses yyyy-MM-dd into local midnight without timezone shifts", () => {
    const parsed = parseDateKey("2026-12-21");
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(11);
    expect(parsed.getDate()).toBe(21);
    expect(toDateKey(parsed)).toBe("2026-12-21");
  });

  it("computes Monday-to-Sunday week boundaries including Sunday and month boundaries", () => {
    // 2026-12-27 is a Sunday — should stay in week Mon 21 – Sun 27 Dec 2026
    const sundayWeek = getWeekDates(parseDateKey("2026-12-27"));
    expect(sundayWeek.map(toDateKey)).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);

    // 2026-12-30 crosses into January 2027
    const yearBoundaryWeek = getWeekDates(parseDateKey("2026-12-30"));
    expect(toDateKey(yearBoundaryWeek[0])).toBe("2026-12-28");
    expect(toDateKey(yearBoundaryWeek[6])).toBe("2027-01-03");
    expect(formatWeekRange(yearBoundaryWeek)).toBe("28 Dec 2026 – 3 Jan 2027");
  });

  it("shifts weeks forward and backward by 7 days", () => {
    const anchor = parseDateKey("2026-12-21");
    expect(toDateKey(shiftWeek(anchor, 1))).toBe("2026-12-28");
    expect(toDateKey(shiftWeek(anchor, -1))).toBe("2026-12-14");
  });

  it("aggregates multiple recipe meals per day and ignores note-only entries", () => {
    const week = getWeekDates(parseDateKey("2026-12-21"));
    const plansByDate: Record<string, MealPlan[]> = {
      "2026-12-21": [
        makePlan("p1", "2026-12-21", "r1"),
        makePlan("p2", "2026-12-21", "r2"),
      ],
      "2026-12-23": [makePlan("p3", "2026-12-23", null, "Dinner out")],
      "2026-12-27": [makePlan("p4", "2026-12-27", "r3")],
      "2026-12-28": [makePlan("p5", "2026-12-28", "outside-week")],
    };

    expect(getWeekRecipeIds(plansByDate, week)).toEqual(["r1", "r2", "r3"]);
  });
});
