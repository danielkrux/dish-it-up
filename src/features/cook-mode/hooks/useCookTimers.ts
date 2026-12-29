import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import Toast from "react-native-toast-message";

import { getItem, setItem } from "~/utils/storage";
import { createTimerId, getCookTimerEngine } from "../timerEngine";
import {
  type CookTimer,
  type CookTimerMetadata,
  type TimerSnapshot,
  type TimerStatus,
} from "../timerTypes";
import { MIN_TIMER_SECONDS } from "../timerUtils";

const TIMERS_STORAGE_KEY = "cook-mode.timers.v1";
const UNDO_WINDOW_MS = 5000;

type DeletedTimerSnapshot = {
  metadata: CookTimerMetadata;
  remainingSeconds: number;
  wasPaused: boolean;
  deletedAtMs: number;
};

export type StartCookTimerInput = {
  defId: string | null;
  recipeId: string;
  recipeName: string;
  stepIndex: number | null;
  label: string;
  durationSeconds: number;
};

function readStoredMetadata(): Record<string, CookTimerMetadata> {
  return getItem<Record<string, CookTimerMetadata>>(TIMERS_STORAGE_KEY) ?? {};
}

function persistMetadata(next: Record<string, CookTimerMetadata>) {
  void setItem(TIMERS_STORAGE_KEY, next);
}

function computeElapsedSeconds(meta: CookTimerMetadata, nowMs: number): number {
  if (meta.lastKnownState === "alerting") {
    return meta.totalSeconds;
  }
  if (meta.lastKnownState === "paused" || meta.startedAtMs === null) {
    return meta.previouslyElapsedSeconds;
  }
  return (
    meta.previouslyElapsedSeconds +
    Math.max(0, (nowMs - meta.startedAtMs) / 1000)
  );
}

function metadataToTimer(meta: CookTimerMetadata, nowMs: number): CookTimer {
  if (meta.lastKnownState === "alerting") {
    return {
      id: meta.id,
      defId: meta.defId,
      recipeId: meta.recipeId,
      recipeName: meta.recipeName,
      stepIndex: meta.stepIndex,
      label: meta.label,
      totalSeconds: meta.totalSeconds,
      remainingSeconds: 0,
      status: "done",
      createdOrder: meta.createdOrder,
    };
  }

  const elapsed = computeElapsedSeconds(meta, nowMs);
  const remaining = Math.max(0, Math.ceil(meta.totalSeconds - elapsed));
  const status: TimerStatus =
    remaining === 0
      ? "done"
      : meta.lastKnownState === "paused"
        ? "paused"
        : "running";

  return {
    id: meta.id,
    defId: meta.defId,
    recipeId: meta.recipeId,
    recipeName: meta.recipeName,
    stepIndex: meta.stepIndex,
    label: meta.label,
    totalSeconds: meta.totalSeconds,
    remainingSeconds: remaining,
    status,
    createdOrder: meta.createdOrder,
  };
}

function triggerLightHaptic() {
  if (Platform.OS !== "web") {
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
  }
}

export function useCookTimers() {
  const engine = useMemo(() => getCookTimerEngine(), []);
  const [metadataMap, setMetadataMap] = useState<
    Record<string, CookTimerMetadata>
  >(() => (engine.isSupported ? readStoredMetadata() : {}));
  const [nowMs, setNowMs] = useState(() => Date.now());

  const metadataRef = useRef(metadataMap);
  useEffect(() => {
    metadataRef.current = metadataMap;
  }, [metadataMap]);

  const nextOrderRef = useRef(
    Object.values(metadataMap).reduce(
      (max, item) => Math.max(max, item.createdOrder),
      0,
    ) + 1,
  );
  const deletedRef = useRef<DeletedTimerSnapshot | null>(null);

  const commitMetadata = useCallback(
    (
      updater: (
        prev: Record<string, CookTimerMetadata>,
      ) => Record<string, CookTimerMetadata>,
    ) => {
      setMetadataMap((prev) => {
        const next = updater(prev);
        metadataRef.current = next;
        persistMetadata(next);
        return next;
      });
    },
    [],
  );

  const reconcileSnapshots = useCallback(
    (snapshots: TimerSnapshot[]) => {
      const now = Date.now();
      const snapshotById = new Map(
        snapshots.map((s) => [s.id.toUpperCase(), s]),
      );

      commitMetadata((prev) => {
        let changed = false;
        const next: Record<string, CookTimerMetadata> = {};

        for (const [key, meta] of Object.entries(prev)) {
          const snap = snapshotById.get(key.toUpperCase());
          if (!snap) {
            changed = true;
            continue;
          }

          let updated = meta;
          if (snap.state === "alerting" && meta.lastKnownState !== "alerting") {
            updated = {
              ...meta,
              lastKnownState: "alerting",
              startedAtMs: null,
              previouslyElapsedSeconds: meta.totalSeconds,
            };
            changed = true;
          } else if (
            snap.state === "paused" &&
            meta.lastKnownState !== "paused"
          ) {
            updated = {
              ...meta,
              lastKnownState: "paused",
              startedAtMs: null,
              previouslyElapsedSeconds: computeElapsedSeconds(meta, now),
            };
            changed = true;
          } else if (
            snap.state === "countdown" &&
            meta.lastKnownState !== "countdown"
          ) {
            const wasAlerting = meta.lastKnownState === "alerting";
            const total = wasAlerting
              ? (snap.postAlertSeconds ?? 120)
              : meta.totalSeconds;
            updated = {
              ...meta,
              lastKnownState: "countdown",
              totalSeconds: total,
              previouslyElapsedSeconds: wasAlerting
                ? 0
                : meta.previouslyElapsedSeconds,
              startedAtMs: now,
            };
            changed = true;
          }

          next[key] = updated;
        }

        return changed ? next : prev;
      });
      setNowMs(now);
    },
    [commitMetadata],
  );

  useEffect(() => {
    if (!engine.isSupported) return;

    let active = true;
    const syncNow = () => {
      void engine
        .getAll()
        .then((snaps) => {
          if (active) reconcileSnapshots(snaps);
        })
        .catch(() => {});
    };

    syncNow();
    const unsubscribe = engine.subscribe((snaps) => {
      if (active) reconcileSnapshots(snaps);
    });
    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        syncNow();
      }
    });

    return () => {
      active = false;
      unsubscribe();
      appStateSub.remove();
    };
  }, [engine, reconcileSnapshots]);

  const timers = useMemo(() => {
    return Object.values(metadataMap)
      .map((meta) => metadataToTimer(meta, nowMs))
      .sort((a, b) => a.createdOrder - b.createdOrder);
  }, [metadataMap, nowMs]);

  const hasRunningTimer = useMemo(
    () => timers.some((t) => t.status === "running"),
    [timers],
  );

  useEffect(() => {
    if (!hasRunningTimer) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [hasRunningTimer]);

  const doneTimers = useMemo(
    () => timers.filter((t) => t.status === "done"),
    [timers],
  );

  const leadTimer = useMemo(() => {
    if (!timers.length) return null;
    if (doneTimers.length) return doneTimers[0];
    const running = timers
      .filter((t) => t.status === "running")
      .sort((a, b) => a.remainingSeconds - b.remainingSeconds);
    if (running.length) return running[0];
    return timers[0];
  }, [doneTimers, timers]);

  const timersByDefId = useMemo(() => {
    const map: Record<string, CookTimer> = {};
    for (const timer of timers) {
      if (timer.defId) {
        map[timer.defId] = timer;
      }
    }
    return map;
  }, [timers]);

  const startTimer = useCallback(
    async (input: StartCookTimerInput): Promise<boolean> => {
      if (!engine.isSupported) return false;

      const allowed = await engine.ensurePermission();
      if (!allowed) return false;

      const id = createTimerId();
      const durationSeconds = Math.max(
        MIN_TIMER_SECONDS,
        Math.round(input.durationSeconds),
      );
      const now = Date.now();
      const createdOrder = nextOrderRef.current++;

      try {
        await engine.schedule({
          id,
          durationSeconds,
          label: input.label,
          recipeName: input.recipeName,
          postAlertSeconds: 120,
        });
      } catch {
        Toast.show({
          type: "error",
          text1: "Couldn't start timer",
        });
        return false;
      }

      const meta: CookTimerMetadata = {
        id,
        defId: input.defId,
        recipeId: input.recipeId,
        recipeName: input.recipeName,
        stepIndex: input.stepIndex,
        label: input.label,
        totalSeconds: durationSeconds,
        startedAtMs: now,
        previouslyElapsedSeconds: 0,
        lastKnownState: "countdown",
        createdOrder,
      };

      commitMetadata((prev) => ({ ...prev, [id]: meta }));
      setNowMs(now);
      triggerLightHaptic();
      return true;
    },
    [commitMetadata, engine],
  );

  const toggleTimer = useCallback(
    async (id: string) => {
      const meta = metadataRef.current[id];
      if (!meta || meta.lastKnownState === "alerting") return;
      const now = Date.now();

      if (meta.lastKnownState === "countdown") {
        const elapsed = computeElapsedSeconds(meta, now);
        try {
          await engine.pause(id);
          commitMetadata((prev) => {
            const current = prev[id];
            if (!current) return prev;
            return {
              ...prev,
              [id]: {
                ...current,
                lastKnownState: "paused",
                startedAtMs: null,
                previouslyElapsedSeconds: elapsed,
              },
            };
          });
          triggerLightHaptic();
        } catch {}
      } else {
        try {
          await engine.resume(id);
          commitMetadata((prev) => {
            const current = prev[id];
            if (!current) return prev;
            return {
              ...prev,
              [id]: {
                ...current,
                lastKnownState: "countdown",
                startedAtMs: now,
              },
            };
          });
          triggerLightHaptic();
        } catch {}
      }
      setNowMs(now);
    },
    [commitMetadata, engine],
  );

  const adjustTimer = useCallback(
    async (id: string, deltaSeconds: number) => {
      const meta = metadataRef.current[id];
      if (!meta) return;

      const now = Date.now();
      const currentTimer = metadataToTimer(meta, now);
      const nextRemaining = Math.max(
        MIN_TIMER_SECONDS,
        currentTimer.remainingSeconds + deltaSeconds,
      );
      const shouldPause = currentTimer.status === "paused";
      const nextId = createTimerId();
      const nextTotal = Math.max(meta.totalSeconds, nextRemaining);

      try {
        await engine.schedule({
          id: nextId,
          durationSeconds: nextRemaining,
          label: meta.label,
          recipeName: meta.recipeName,
          postAlertSeconds: 120,
        });
        if (shouldPause) {
          await engine.pause(nextId).catch(() => {});
        }
      } catch {
        return;
      }

      const nextMeta: CookTimerMetadata = {
        ...meta,
        id: nextId,
        totalSeconds: nextTotal,
        previouslyElapsedSeconds: Math.max(0, nextTotal - nextRemaining),
        startedAtMs: shouldPause ? null : now,
        lastKnownState: shouldPause ? "paused" : "countdown",
      };

      commitMetadata((prev) => {
        const next = { ...prev };
        delete next[id];
        next[nextId] = nextMeta;
        return next;
      });
      if (meta.lastKnownState === "alerting") {
        await engine.stop(id).catch(() => engine.cancel(id).catch(() => {}));
      } else {
        await engine.cancel(id).catch(() => {});
      }
      setNowMs(now);
      triggerLightHaptic();
    },
    [commitMetadata, engine],
  );

  const restartTimer = useCallback(
    async (id: string) => {
      const meta = metadataRef.current[id];
      if (!meta) return;

      const durationSeconds = Math.max(
        MIN_TIMER_SECONDS,
        Math.round(meta.totalSeconds),
      );
      const now = Date.now();
      const nextId = createTimerId();

      try {
        await engine.schedule({
          id: nextId,
          durationSeconds,
          label: meta.label,
          recipeName: meta.recipeName,
          postAlertSeconds: 120,
        });
      } catch {
        Toast.show({
          type: "error",
          text1: "Couldn't restart timer",
        });
        return;
      }

      const nextMeta: CookTimerMetadata = {
        ...meta,
        id: nextId,
        totalSeconds: durationSeconds,
        previouslyElapsedSeconds: 0,
        startedAtMs: now,
        lastKnownState: "countdown",
      };

      commitMetadata((prev) => {
        const next = { ...prev };
        delete next[id];
        next[nextId] = nextMeta;
        return next;
      });
      if (meta.lastKnownState === "alerting") {
        await engine.stop(id).catch(() => engine.cancel(id).catch(() => {}));
      } else {
        await engine.cancel(id).catch(() => {});
      }
      setNowMs(now);
      triggerLightHaptic();
    },
    [commitMetadata, engine],
  );

  const snoozeTimer = useCallback(
    async (id: string, seconds = 120) => {
      const meta = metadataRef.current[id];
      if (!meta) return;
      const now = Date.now();

      try {
        if (meta.lastKnownState === "alerting") {
          await engine.snooze(id, seconds);
        } else {
          await adjustTimer(id, seconds);
          Toast.show({ type: "success", text1: "Snoozed · +2:00" });
          return;
        }
      } catch {
        await adjustTimer(id, seconds);
        Toast.show({ type: "success", text1: "Snoozed · +2:00" });
        return;
      }

      commitMetadata((prev) => {
        const current = prev[id];
        if (!current) return prev;
        return {
          ...prev,
          [id]: {
            ...current,
            totalSeconds: seconds,
            previouslyElapsedSeconds: 0,
            startedAtMs: now,
            lastKnownState: "countdown",
          },
        };
      });
      setNowMs(now);
      triggerLightHaptic();
      Toast.show({ type: "success", text1: "Snoozed · +2:00" });
    },
    [adjustTimer, commitMetadata, engine],
  );

  const dismissTimer = useCallback(
    async (id: string) => {
      const meta = metadataRef.current[id];
      if (!meta) return;

      try {
        if (meta.lastKnownState === "alerting") {
          await engine.stop(id).catch(() => engine.cancel(id));
        } else {
          await engine.cancel(id);
        }
      } catch {
        // Always clear local metadata if the native alarm is already gone.
      }

      commitMetadata((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      triggerLightHaptic();
    },
    [commitMetadata, engine],
  );

  const undoDelete = useCallback(async () => {
    const snapshot = deletedRef.current;
    if (!snapshot) return;
    deletedRef.current = null;

    const now = Date.now();
    const elapsedSinceDelete = snapshot.wasPaused
      ? 0
      : Math.floor((now - snapshot.deletedAtMs) / 1000);
    const remaining = Math.max(
      0,
      snapshot.remainingSeconds - elapsedSinceDelete,
    );
    const nextId = createTimerId();

    if (remaining <= 0) {
      Toast.show({ type: "info", text1: "Timer already finished" });
      return;
    }

    try {
      await engine.schedule({
        id: nextId,
        durationSeconds: remaining,
        label: snapshot.metadata.label,
        recipeName: snapshot.metadata.recipeName,
        postAlertSeconds: 120,
      });
      if (snapshot.wasPaused) {
        await engine.pause(nextId).catch(() => {});
      }
    } catch {
      return;
    }

    const restored: CookTimerMetadata = {
      ...snapshot.metadata,
      id: nextId,
      previouslyElapsedSeconds: Math.max(
        0,
        snapshot.metadata.totalSeconds - remaining,
      ),
      startedAtMs: snapshot.wasPaused ? null : now,
      lastKnownState: snapshot.wasPaused ? "paused" : "countdown",
    };

    commitMetadata((prev) => ({ ...prev, [nextId]: restored }));
    setNowMs(now);
  }, [commitMetadata, engine]);

  const undoDeleteRef = useRef(undoDelete);
  useEffect(() => {
    undoDeleteRef.current = undoDelete;
  }, [undoDelete]);

  const deleteTimer = useCallback(
    async (id: string) => {
      const meta = metadataRef.current[id];
      if (!meta) return;

      const now = Date.now();
      const timer = metadataToTimer(meta, now);
      deletedRef.current = {
        metadata: meta,
        remainingSeconds: timer.remainingSeconds,
        wasPaused: timer.status === "paused",
        deletedAtMs: now,
      };

      await engine.cancel(id).catch(() => {});

      commitMetadata((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      triggerLightHaptic();

      Toast.show({
        type: "info",
        text1: "Timer deleted",
        visibilityTime: UNDO_WINDOW_MS,
        props: {
          actionLabel: "Undo",
          onAction: () => {
            void undoDeleteRef.current();
          },
        },
      });
    },
    [commitMetadata, engine],
  );

  return {
    isSupported: engine.isSupported,
    timers,
    leadTimer,
    doneTimers,
    timersByDefId,
    startTimer,
    toggleTimer,
    adjustTimer,
    restartTimer,
    snoozeTimer,
    dismissTimer,
    deleteTimer,
  };
}
