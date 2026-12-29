export type TimerStatus = "running" | "paused" | "done";

export type ParsedStepTimer = {
  id: string;
  stepIndex: number;
  start: number;
  end: number;
  matchText: string;
  minSeconds: number;
  maxSeconds: number;
  choices: number[];
  label: string;
};

export type TimerSnapshot = {
  id: string;
  state: "scheduled" | "countdown" | "paused" | "alerting";
  preAlertSeconds: number | null;
  postAlertSeconds: number | null;
};

export type CookTimerMetadata = {
  id: string;
  defId: string | null;
  recipeId: string;
  recipeName: string;
  stepIndex: number | null;
  label: string;
  totalSeconds: number;
  startedAtMs: number | null;
  previouslyElapsedSeconds: number;
  lastKnownState: "countdown" | "paused" | "alerting";
  createdOrder: number;
};

export type CookTimer = {
  id: string;
  defId: string | null;
  recipeId: string;
  recipeName: string;
  stepIndex: number | null;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  status: TimerStatus;
  createdOrder: number;
};

export type TimerDraftSource = {
  defId: string;
  recipeId: string;
  recipeName: string;
  stepIndex: number;
  label: string;
  initialSeconds: number;
  suggestionMinutes: number[];
};

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatShortClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
