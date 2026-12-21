export type ParsedTotalTime = {
  totalTimeMinutes: number | null;
  totalTimeText: string | null;
};

export type ParsedRecipeYield = {
  servings: number | null;
  yieldText: string | null;
};

function formatDurationMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours} hr ${minutes} min`;
  if (hours > 0) return `${hours} hr`;
  return `${minutes} min`;
}

/** Parse free-form or ISO 8601 duration text into numeric minutes and display text. */
export function parseTotalTime(
  raw: string | null | undefined,
): ParsedTotalTime {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { totalTimeMinutes: null, totalTimeText: null };
  }

  const isoMatch = trimmed.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i,
  );
  if (isoMatch) {
    const days = Number(isoMatch[1] ?? 0);
    const hours = Number(isoMatch[2] ?? 0) + days * 24;
    const minutes = Number(isoMatch[3] ?? 0);
    const total = hours * 60 + minutes;
    if (total > 0) {
      return {
        totalTimeMinutes: total,
        totalTimeText: formatDurationMinutes(total),
      };
    }
    return { totalTimeMinutes: null, totalTimeText: null };
  }

  if (/^\d+$/.test(trimmed)) {
    const total = Number(trimmed);
    if (Number.isFinite(total) && total > 0) {
      return {
        totalTimeMinutes: total,
        totalTimeText: formatDurationMinutes(total),
      };
    }
    return { totalTimeMinutes: null, totalTimeText: null };
  }

  const hoursMatch = trimmed.match(
    /(\d+)\s*(?:hours?|hrs?|h|uur|uren)(?!\p{L})/iu,
  );
  const minutesMatch = trimmed.match(
    /(\d+)\s*(?:minutes?|mins?|minuten|min\.?|m)(?!\p{L})/iu,
  );

  if (hoursMatch || minutesMatch) {
    const hours = hoursMatch ? Number(hoursMatch[1]) : 0;
    const minutes = minutesMatch ? Number(minutesMatch[1]) : 0;
    const total = hours * 60 + minutes;
    if (total > 0) {
      return {
        totalTimeMinutes: total,
        totalTimeText: formatDurationMinutes(total),
      };
    }
  }

  return { totalTimeMinutes: null, totalTimeText: trimmed };
}

/** Parse yield text such as "4", "4 servings", or "12 muffins". */
export function parseRecipeYield(
  raw: string | null | undefined,
): ParsedRecipeYield {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { servings: null, yieldText: null };
  }

  if (/^\d+$/.test(trimmed)) {
    const parsed = Number(trimmed);
    return {
      servings: Number.isFinite(parsed) && parsed > 0 ? parsed : null,
      yieldText: null,
    };
  }

  const match = trimmed.match(/\d+/);
  const parsed = match ? Number(match[0]) : null;
  const servings =
    parsed !== null && Number.isFinite(parsed) && parsed > 0 ? parsed : null;

  // Avoid duplicating plain "4 servings" / "4 personen" in yieldText when servings is stored.
  const isGenericServings =
    /^\d+\s*(?:servings?|people|persons?|personen|porties?)$/i.test(trimmed);

  return {
    servings,
    yieldText: isGenericServings ? null : trimmed,
  };
}

/** Keep only integer ratings between 1 and 5; map invalid legacy values to null. */
export function sanitizeRating(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 5) return null;
  return num;
}

/** Filter a list of image URLs down to non-empty HTTP/HTTPS strings. */
export function filterRemoteImageUrls(
  images: (string | null | undefined)[] | null | undefined,
): string[] {
  if (!images?.length) return [];
  const result: string[] = [];
  for (const raw of images) {
    const url = raw?.trim();
    if (!url) continue;
    if (url.startsWith("http://") || url.startsWith("https://")) {
      result.push(url);
    }
  }
  return result;
}
