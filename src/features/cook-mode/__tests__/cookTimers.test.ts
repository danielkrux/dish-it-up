import type { CookTimer, ParsedStepTimer } from "../timerTypes";
import {
  MAX_TIMER_SECONDS,
  buildTimerDraftFromStepTimer,
  combineDurationSeconds,
  formatDefaultTimerLabel,
  formatSuggestionChipLabel,
  getRangeEndpointMinutes,
  getTimerRemainingRatio,
  getTimerRowContext,
  isTimerStepReachable,
  splitDurationSeconds,
  updateDurationUnit,
} from "../timerUtils";

function makeTimer(overrides: Partial<CookTimer> = {}): CookTimer {
  return {
    id: "tm-1",
    defId: "recipe-1:0:10-20",
    recipeId: "recipe-1",
    recipeName: "Lemon Pasta",
    stepIndex: 0,
    label: "Boil pasta",
    totalSeconds: 480,
    remainingSeconds: 240,
    status: "running",
    createdOrder: 1,
    ...overrides,
  };
}

function makeStepTimer(overrides: Partial<ParsedStepTimer> = {}): ParsedStepTimer {
  return {
    id: "recipe-1:1:20-31",
    stepIndex: 1,
    start: 20,
    end: 31,
    matchText: "2–3 minuten",
    minSeconds: 120,
    maxSeconds: 180,
    choices: [2, 3],
    label: "Brown meatballs",
    ...overrides,
  };
}

describe("duration unit helpers", () => {
  it("splits and clamps seconds into hours, minutes, and seconds", () => {
    expect(splitDurationSeconds(0)).toEqual({ hours: 0, minutes: 0, seconds: 0 });
    expect(splitDurationSeconds(10)).toEqual({ hours: 0, minutes: 0, seconds: 10 });
    expect(splitDurationSeconds(150)).toEqual({ hours: 0, minutes: 2, seconds: 30 });
    expect(splitDurationSeconds(MAX_TIMER_SECONDS)).toEqual({
      hours: 23,
      minutes: 59,
      seconds: 59,
    });
    expect(splitDurationSeconds(-5)).toEqual({ hours: 0, minutes: 0, seconds: 0 });
    expect(splitDurationSeconds(MAX_TIMER_SECONDS + 500)).toEqual({
      hours: 23,
      minutes: 59,
      seconds: 59,
    });
    expect(splitDurationSeconds(Number.NaN)).toEqual({
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });

  it("combines hours, minutes, and seconds with clamping", () => {
    expect(combineDurationSeconds(0, 10, 0)).toBe(600);
    expect(combineDurationSeconds(1, 2, 3)).toBe(3723);
    expect(combineDurationSeconds(99, 99, 99)).toBe(MAX_TIMER_SECONDS);
    expect(combineDurationSeconds(-1, -5, -10)).toBe(0);
  });

  it("replaces only the changed unit and clears chip match when seconds change", () => {
    const startAtTwoThirty = 150;
    const suggestionMinutes = [2, 3];

    expect(
      suggestionMinutes.some((m) => m * 60 === startAtTwoThirty),
    ).toBe(false);

    // Selecting the "3 min" chip resets seconds to 0
    const afterChip = 3 * 60;
    expect(afterChip).toBe(180);
    expect(splitDurationSeconds(afterChip)).toEqual({
      hours: 0,
      minutes: 3,
      seconds: 0,
    });
    expect(suggestionMinutes.some((m) => m * 60 === afterChip)).toBe(true);

    // Changing seconds clears chip selection while preserving hours and minutes
    const afterSecondsEdit = updateDurationUnit(afterChip, "seconds", 5);
    expect(afterSecondsEdit).toBe(185);
    expect(
      suggestionMinutes.some((m) => m * 60 === afterSecondsEdit),
    ).toBe(false);

    // Changing hours preserves minutes and seconds
    expect(updateDurationUnit(afterSecondsEdit, "hours", 1)).toBe(3785);

    // Changing minutes preserves hours and seconds
    expect(updateDurationUnit(3785, "minutes", 12)).toBe(4325);
  });
});

describe("draft and label helpers", () => {
  it("extracts only the endpoint minutes for range suggestions", () => {
    expect(getRangeEndpointMinutes([])).toEqual([]);
    expect(getRangeEndpointMinutes([5])).toEqual([]);
    expect(getRangeEndpointMinutes([5, 5])).toEqual([]);
    expect(getRangeEndpointMinutes([2, 3])).toEqual([2, 3]);
    expect(getRangeEndpointMinutes([8, 9, 10])).toEqual([8, 10]);
  });

  it("builds a step timer draft preserving linkage for range and exact timers", () => {
    const recipe = { id: "recipe-1", name: "Meatballs" };

    const rangeDraft = buildTimerDraftFromStepTimer(makeStepTimer(), recipe);
    expect(rangeDraft).toEqual({
      defId: "recipe-1:1:20-31",
      recipeId: "recipe-1",
      recipeName: "Meatballs",
      stepIndex: 1,
      label: "Brown meatballs",
      initialSeconds: 120,
      suggestionMinutes: [2, 3],
    });

    const exactDraft = buildTimerDraftFromStepTimer(
      makeStepTimer({
        id: "recipe-1:2:10-19",
        stepIndex: 2,
        matchText: "3 minuten",
        minSeconds: 180,
        maxSeconds: 180,
        choices: [],
        label: "Roast garlic",
      }),
      recipe,
    );
    expect(exactDraft).toEqual({
      defId: "recipe-1:2:10-19",
      recipeId: "recipe-1",
      recipeName: "Meatballs",
      stepIndex: 2,
      label: "Roast garlic",
      initialSeconds: 180,
      suggestionMinutes: [],
    });

    const clampedDraft = buildTimerDraftFromStepTimer(
      makeStepTimer({ minSeconds: MAX_TIMER_SECONDS + 100 }),
      recipe,
    );
    expect(clampedDraft.initialSeconds).toBe(MAX_TIMER_SECONDS);
  });

  it("formats suggestion chip labels and fallback timer labels", () => {
    expect(formatSuggestionChipLabel(2)).toBe("2 min");
    expect(formatSuggestionChipLabel(60)).toBe("1 hr");
    expect(formatSuggestionChipLabel(90)).toBe("1 hr 30 min");

    expect(formatDefaultTimerLabel(0)).toBe("Timer");
    expect(formatDefaultTimerLabel(45)).toBe("45 sec timer");
    expect(formatDefaultTimerLabel(600)).toBe("10 min timer");
    expect(formatDefaultTimerLabel(90)).toBe("1 min 30 sec timer");
    expect(formatDefaultTimerLabel(3600)).toBe("1 hr timer");
    expect(formatDefaultTimerLabel(3665)).toBe("1 hr 1 min 5 sec timer");
  });
});

describe("timer row helpers", () => {
  it("checks whether a timer step is reachable in the active recipe", () => {
    const stepTimer = makeTimer({ recipeId: "recipe-1", stepIndex: 1 });
    const manualTimer = makeTimer({
      recipeId: "recipe-1",
      defId: null,
      stepIndex: null,
    });
    const otherRecipeTimer = makeTimer({ recipeId: "recipe-2", stepIndex: 1 });
    const outOfRangeTimer = makeTimer({ recipeId: "recipe-1", stepIndex: 4 });

    expect(isTimerStepReachable(stepTimer, "recipe-1", 0, 4)).toBe(true);
    expect(isTimerStepReachable(stepTimer, "recipe-1", 1, 4)).toBe(false);
    expect(isTimerStepReachable(stepTimer, undefined, 0, 4)).toBe(false);
    expect(isTimerStepReachable(manualTimer, "recipe-1", 0, 4)).toBe(false);
    expect(isTimerStepReachable(otherRecipeTimer, "recipe-1", 0, 4)).toBe(false);
    expect(isTimerStepReachable(outOfRangeTimer, "recipe-1", 0, 4)).toBe(false);
  });

  it("builds row context omitting repeated recipe names for single-recipe sessions", () => {
    expect(
      getTimerRowContext(makeTimer({ status: "running", stepIndex: 1 }), {
        showRecipeName: false,
      }),
    ).toBe("Step 2");

    expect(
      getTimerRowContext(makeTimer({ status: "paused", stepIndex: 1 }), {
        showRecipeName: false,
      }),
    ).toBe("Paused · Step 2");

    expect(
      getTimerRowContext(makeTimer({ status: "done", stepIndex: 0 }), {
        showRecipeName: true,
      }),
    ).toBe("Done · Lemon Pasta · Step 1");

    expect(
      getTimerRowContext(makeTimer({ status: "running", stepIndex: null }), {
        showRecipeName: false,
      }),
    ).toBe("");
  });

  it("computes remaining ratio clamped between 0 and 1", () => {
    expect(getTimerRemainingRatio({ remainingSeconds: 150, totalSeconds: 300 })).toBe(0.5);
    expect(getTimerRemainingRatio({ remainingSeconds: 0, totalSeconds: 300 })).toBe(0);
    expect(getTimerRemainingRatio({ remainingSeconds: 100, totalSeconds: 0 })).toBe(0);
    expect(getTimerRemainingRatio({ remainingSeconds: 400, totalSeconds: 300 })).toBe(1);
    expect(getTimerRemainingRatio({ remainingSeconds: -10, totalSeconds: 300 })).toBe(0);
  });
});
