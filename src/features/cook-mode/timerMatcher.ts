import type { ExtractedStepTimerAI } from "../../../modules/dish-ai";
import type { ParsedStepTimer } from "./timerTypes";

export type InstructionSegment =
  | { type: "text"; text: string }
  | { type: "ingredient"; text: string }
  | { type: "timer"; text: string; timer: ParsedStepTimer };

const MIN_TIMER_SECONDS = 10;
const MAX_TIMER_SECONDS = 12 * 3600;

const DURATION_FALLBACK_REGEX =
  /\b(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(uren|uur|hours?|hrs?|minuten|minuut|minutes?|mins?|min\.?|seconden|seconde|seconds?|secs?)\b/gi;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function unitToSecondsMultiplier(unit: string): number {
  const lower = unit.toLowerCase().replace(/\.$/, "");
  if (lower.startsWith("uur") || lower.startsWith("uren") || lower.startsWith("h")) {
    return 3600;
  }
  if (lower.startsWith("s")) {
    return 1;
  }
  return 60;
}

function buildTimerDefId(
  recipeId: string,
  stepIndex: number,
  start: number,
  end: number,
): string {
  return `${recipeId}:${stepIndex}:${start}-${end}`;
}

function findMatchSpan(
  instruction: string,
  matchText: string,
): { start: number; end: number } | null {
  const exactIdx = instruction.toLowerCase().indexOf(matchText.toLowerCase());
  if (exactIdx !== -1) {
    return { start: exactIdx, end: exactIdx + matchText.length };
  }

  // Tolerate dash variants (-, –, —) and whitespace differences from AI output.
  const pattern = escapeRegExp(matchText)
    .replace(/[-–—]/g, "[-–—]")
    .replace(/\s+/g, "\\s+");
  const match = new RegExp(pattern, "iu").exec(instruction);
  if (!match || match[0].length === 0) {
    return null;
  }
  return { start: match.index, end: match.index + match[0].length };
}

function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

export function buildRangeChoices(
  minSeconds: number,
  maxSeconds: number,
): number[] {
  if (maxSeconds <= minSeconds) return [];
  const minMinutes = Math.max(1, Math.round(minSeconds / 60));
  const maxMinutes = Math.max(minMinutes, Math.round(maxSeconds / 60));
  if (maxMinutes <= minMinutes) return [];

  if (maxMinutes - minMinutes === 1) {
    return [minMinutes, maxMinutes];
  }
  const midMinutes = Math.round((minMinutes + maxMinutes) / 2);
  return Array.from(new Set([minMinutes, midMinutes, maxMinutes]));
}

function deriveFallbackLabel(instruction: string, start: number, stepIndex: number): string {
  const before = instruction
    .slice(0, start)
    .split(/[.;!?]/)
    .pop()
    ?.replace(/\b(?:nog|voor|for|about|ongeveer|ca\.?)\s*$/i, "")
    .trim();

  if (!before) {
    return `Step ${stepIndex + 1}`;
  }

  const words = before.split(/\s+/).filter(Boolean);
  if (!words.length) {
    return `Step ${stepIndex + 1}`;
  }
  const snippet = words.slice(-3).join(" ");
  return snippet.charAt(0).toUpperCase() + snippet.slice(1);
}

export function extractStepTimersFallback(
  recipeId: string,
  instruction: string,
  stepIndex: number,
): ParsedStepTimer[] {
  if (!instruction.trim()) return [];
  DURATION_FALLBACK_REGEX.lastIndex = 0;

  const timers: ParsedStepTimer[] = [];
  let match: RegExpExecArray | null = DURATION_FALLBACK_REGEX.exec(instruction);

  while (match !== null) {
    const rawMin = Number.parseFloat(match[1].replace(",", "."));
    const rawMax = match[2]
      ? Number.parseFloat(match[2].replace(",", "."))
      : rawMin;
    const multiplier = unitToSecondsMultiplier(match[3]);

    if (Number.isFinite(rawMin) && Number.isFinite(rawMax) && rawMin > 0) {
      const minSeconds = Math.round(Math.min(rawMin, rawMax) * multiplier);
      const maxSeconds = Math.round(Math.max(rawMin, rawMax) * multiplier);

      if (minSeconds >= MIN_TIMER_SECONDS && maxSeconds <= MAX_TIMER_SECONDS) {
        const start = match.index;
        const end = start + match[0].length;
        timers.push({
          id: buildTimerDefId(recipeId, stepIndex, start, end),
          stepIndex,
          start,
          end,
          matchText: match[0],
          minSeconds,
          maxSeconds,
          choices: buildRangeChoices(minSeconds, maxSeconds),
          label: deriveFallbackLabel(instruction, start, stepIndex),
        });
      }
    }

    if (match[0].length === 0) break;
    match = DURATION_FALLBACK_REGEX.exec(instruction);
  }

  return timers;
}

export function sanitizeExtractedTimers(
  recipeId: string,
  instructions: string[],
  rawEntries: ExtractedStepTimerAI[],
): Record<number, ParsedStepTimer[]> {
  const byStep: Record<number, ParsedStepTimer[]> = {};

  for (const entry of rawEntries) {
    if (!Number.isInteger(entry.stepIndex)) continue;

    const matchText = entry.matchText?.trim();
    if (!matchText) continue;

    const minSeconds = Math.round(entry.minSeconds);
    const maxSeconds = Math.round(Math.max(entry.minSeconds, entry.maxSeconds));
    if (
      !Number.isFinite(minSeconds) ||
      !Number.isFinite(maxSeconds) ||
      minSeconds < MIN_TIMER_SECONDS ||
      maxSeconds > MAX_TIMER_SECONDS
    ) {
      continue;
    }

    // Check reported 0-based stepIndex first, then stepIndex - 1 in case model returned 1-based.
    const candidateIndices = [entry.stepIndex, entry.stepIndex - 1];
    let resolvedStepIndex = -1;
    let resolvedSpan: { start: number; end: number } | null = null;

    for (const candidateIndex of candidateIndices) {
      if (candidateIndex < 0 || candidateIndex >= instructions.length) continue;
      const instruction = instructions[candidateIndex];
      if (!instruction) continue;
      const span = findMatchSpan(instruction, matchText);
      if (span) {
        resolvedStepIndex = candidateIndex;
        resolvedSpan = span;
        break;
      }
    }

    if (resolvedStepIndex === -1 || !resolvedSpan) continue;

    const instruction = instructions[resolvedStepIndex];
    const existing = byStep[resolvedStepIndex] ?? [];
    const { start, end } = resolvedSpan;

    if (existing.some((item) => rangesOverlap(start, end, item.start, item.end))) {
      continue;
    }

    const label = entry.label?.trim() || `Step ${resolvedStepIndex + 1}`;
    existing.push({
      id: buildTimerDefId(recipeId, resolvedStepIndex, start, end),
      stepIndex: resolvedStepIndex,
      start,
      end,
      matchText: instruction.slice(start, end),
      minSeconds,
      maxSeconds,
      choices: buildRangeChoices(minSeconds, maxSeconds),
      label,
    });
    byStep[resolvedStepIndex] = existing;
  }

  for (const stepKey of Object.keys(byStep)) {
    byStep[Number(stepKey)].sort((a, b) => a.start - b.start);
  }

  return byStep;
}

export function mergeStepTimers(
  aiByStep: Record<number, ParsedStepTimer[]>,
  fallbackByStep: Record<number, ParsedStepTimer[]>,
  stepCount: number,
): Record<number, ParsedStepTimer[]> {
  const merged: Record<number, ParsedStepTimer[]> = {};

  for (let i = 0; i < stepCount; i++) {
    const aiTimers = aiByStep[i] ?? [];
    const fallbackTimers = fallbackByStep[i] ?? [];
    if (!aiTimers.length && !fallbackTimers.length) continue;

    const combined = [...aiTimers];
    for (const fallback of fallbackTimers) {
      const overlapsAI = combined.some((existing) =>
        rangesOverlap(fallback.start, fallback.end, existing.start, existing.end),
      );
      if (!overlapsAI) {
        combined.push(fallback);
      }
    }
    combined.sort((a, b) => a.start - b.start);
    merged[i] = combined;
  }

  return merged;
}

export function buildInstructionSegments(
  instruction: string,
  ingredientPhrases: string[],
  stepTimers: ParsedStepTimer[] = [],
): InstructionSegment[] {
  if (!instruction) return [];

  type Token = {
    start: number;
    end: number;
    type: "ingredient" | "timer";
    text: string;
    timer?: ParsedStepTimer;
  };

  const tokens: Token[] = [];

  for (const timer of stepTimers) {
    if (timer.start >= 0 && timer.end > timer.start && timer.end <= instruction.length) {
      tokens.push({
        start: timer.start,
        end: timer.end,
        type: "timer",
        text: instruction.slice(timer.start, timer.end),
        timer,
      });
    }
  }

  const sortedPhrases = Array.from(
    new Set(ingredientPhrases.map((p) => p.trim()).filter(Boolean)),
  ).sort((a, b) => b.length - a.length);

  for (const phrase of sortedPhrases) {
    const regex = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(phrase)}(?![\\p{L}\\p{N}])`,
      "giu",
    );
    let match: RegExpExecArray | null = regex.exec(instruction);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (end > start) {
        tokens.push({
          start,
          end,
          type: "ingredient",
          text: match[0],
        });
      }
      if (match[0].length === 0) break;
      match = regex.exec(instruction);
    }
  }

  if (!tokens.length) {
    return [{ type: "text", text: instruction }];
  }

  // Timer chips always take precedence over overlapping ingredient highlights.
  tokens.sort((a, b) => {
    if (a.type !== b.type) return a.type === "timer" ? -1 : 1;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: Token[] = [];
  for (const token of tokens) {
    if (!accepted.some((item) => rangesOverlap(token.start, token.end, item.start, item.end))) {
      accepted.push(token);
    }
  }

  accepted.sort((a, b) => a.start - b.start);

  const segments: InstructionSegment[] = [];
  let cursor = 0;

  for (const token of accepted) {
    if (token.start > cursor) {
      segments.push({ type: "text", text: instruction.slice(cursor, token.start) });
    }
    if (token.type === "timer" && token.timer) {
      segments.push({ type: "timer", text: token.text, timer: token.timer });
    } else {
      segments.push({ type: "ingredient", text: token.text });
    }
    cursor = token.end;
  }

  if (cursor < instruction.length) {
    segments.push({ type: "text", text: instruction.slice(cursor) });
  }

  return segments;
}
