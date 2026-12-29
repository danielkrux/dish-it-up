import type {
  CookTimer,
  ParsedStepTimer,
  TimerDraftSource,
} from "./timerTypes";

export const MIN_TIMER_SECONDS = 10;
export const MAX_TIMER_SECONDS = 23 * 3600 + 59 * 60 + 59;
export const DEFAULT_MANUAL_TIMER_SECONDS = 600;

export type DurationUnit = "hours" | "minutes" | "seconds";

export type DurationParts = {
  hours: number;
  minutes: number;
  seconds: number;
};

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

export function splitDurationSeconds(totalSeconds: number): DurationParts {
  const safe = clampInt(totalSeconds, 0, MAX_TIMER_SECONDS);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return { hours, minutes, seconds };
}

export function combineDurationSeconds(
  hours: number,
  minutes: number,
  seconds: number,
): number {
  const h = clampInt(hours, 0, 23);
  const m = clampInt(minutes, 0, 59);
  const s = clampInt(seconds, 0, 59);
  return h * 3600 + m * 60 + s;
}

export function updateDurationUnit(
  currentSeconds: number,
  unit: DurationUnit,
  value: number,
): number {
  const parts = splitDurationSeconds(currentSeconds);
  parts[unit] = value;
  return combineDurationSeconds(parts.hours, parts.minutes, parts.seconds);
}

export function getRangeEndpointMinutes(choices: number[]): number[] {
  if (choices.length <= 1) return [];
  const first = choices[0];
  const last = choices[choices.length - 1];
  if (first === last) return [];
  return [first, last];
}

export function buildTimerDraftFromStepTimer(
  timerDef: ParsedStepTimer,
  recipe: { id: string; name: string },
): TimerDraftSource {
  const roundedSeconds = Number.isFinite(timerDef.minSeconds)
    ? Math.round(timerDef.minSeconds)
    : 0;
  return {
    defId: timerDef.id,
    recipeId: recipe.id,
    recipeName: recipe.name,
    stepIndex: timerDef.stepIndex,
    label: timerDef.label,
    initialSeconds: Math.max(0, Math.min(MAX_TIMER_SECONDS, roundedSeconds)),
    suggestionMinutes: getRangeEndpointMinutes(timerDef.choices),
  };
}

export function formatSuggestionChipLabel(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) {
    return `${safe} min`;
  }
  const hours = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hours} hr` : `${hours} hr ${rem} min`;
}

export function formatDefaultTimerLabel(durationSeconds: number): string {
  const { hours, minutes, seconds } = splitDurationSeconds(durationSeconds);
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} hr`);
  if (minutes > 0) parts.push(`${minutes} min`);
  if (seconds > 0) parts.push(`${seconds} sec`);
  return parts.length > 0 ? `${parts.join(" ")} timer` : "Timer";
}

export function getTimerRemainingRatio(
  timer: Pick<CookTimer, "remainingSeconds" | "totalSeconds">,
): number {
  if (timer.totalSeconds <= 0) return 0;
  return Math.max(0, Math.min(1, timer.remainingSeconds / timer.totalSeconds));
}

export function isTimerStepReachable(
  timer: CookTimer,
  currentRecipeId: string | undefined,
  currentStepIndex: number,
  totalSteps: number,
): boolean {
  return (
    currentRecipeId !== undefined &&
    timer.recipeId === currentRecipeId &&
    timer.stepIndex !== null &&
    timer.stepIndex >= 0 &&
    timer.stepIndex < totalSteps &&
    timer.stepIndex !== currentStepIndex
  );
}

export function getTimerRowContext(
  timer: CookTimer,
  options: { showRecipeName: boolean },
): string {
  const statusLabel =
    timer.status === "done"
      ? "Done"
      : timer.status === "paused"
        ? "Paused"
        : null;
  const recipeLabel = options.showRecipeName ? timer.recipeName : null;
  const stepLabel =
    timer.stepIndex !== null ? `Step ${timer.stepIndex + 1}` : null;
  return [statusLabel, recipeLabel, stepLabel].filter(Boolean).join(" · ");
}
