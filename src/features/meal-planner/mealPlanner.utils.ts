import {
  addDays,
  eachDayOfInterval,
  format,
  startOfWeek,
} from "date-fns";

import type { MealPlan } from "./mealPlanner.types";

export function toDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/**
 * Parses a `yyyy-MM-dd` key or date string into a local midnight `Date`
 * so UTC offsets never shift the calendar day.
 */
export function parseDateKey(value?: string): Date {
  if (!value) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const parsed = new Date(year, month, day);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  const fallback = new Date(value);
  if (!Number.isNaN(fallback.getTime())) {
    return new Date(
      fallback.getFullYear(),
      fallback.getMonth(),
      fallback.getDate(),
    );
  }

  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getWeekDates(anchorDate: Date): Date[] {
  const start = startOfWeek(anchorDate, { weekStartsOn: 1 });
  return eachDayOfInterval({
    start,
    end: addDays(start, 6),
  });
}

export function shiftWeek(anchorDate: Date, deltaWeeks: number): Date {
  return addDays(anchorDate, deltaWeeks * 7);
}

export function formatWeekRange(weekDates: Date[]): string {
  if (weekDates.length === 0) return "";
  const first = weekDates[0];
  const last = weekDates[weekDates.length - 1];
  if (first.getFullYear() !== last.getFullYear()) {
    return `${format(first, "d MMM yyyy")} – ${format(last, "d MMM yyyy")}`;
  }
  return `${format(first, "d MMM")} – ${format(last, "d MMM")}`;
}

export function getWeekRecipeIds(
  plansByDate: Record<string, MealPlan[] | undefined>,
  weekDates: Date[],
): string[] {
  const ids: string[] = [];
  for (const day of weekDates) {
    const entries = plansByDate[toDateKey(day)] ?? [];
    for (const entry of entries) {
      if (entry.recipeId) {
        ids.push(entry.recipeId);
      }
    }
  }
  return ids;
}
