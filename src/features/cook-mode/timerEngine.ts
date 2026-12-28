import { Alert, Linking, Platform } from "react-native";

import {
  addNativeAlarmsListener,
  cancelNativeTimer,
  getNativeAlarms,
  getTimerAvailability,
  getTimerAuthorizationState,
  pauseNativeTimer,
  requestTimerAuthorization,
  resumeNativeTimer,
  scheduleNativeTimer,
  snoozeNativeTimer,
  stopNativeTimer,
} from "../../../modules/dish-timers";
import type { TimerSnapshot } from "./timerTypes";

export type ScheduleTimerInput = {
  id: string;
  durationSeconds: number;
  label: string;
  recipeName: string;
  postAlertSeconds?: number;
};

export interface CookTimerEngine {
  readonly isSupported: boolean;
  ensurePermission(): Promise<boolean>;
  schedule(input: ScheduleTimerInput): Promise<void>;
  pause(id: string): Promise<void>;
  resume(id: string): Promise<void>;
  cancel(id: string): Promise<void>;
  stop(id: string): Promise<void>;
  snooze(id: string, seconds: number): Promise<void>;
  getAll(): Promise<TimerSnapshot[]>;
  subscribe(listener: (snapshots: TimerSnapshot[]) => void): () => void;
}

class AlarmKitTimerEngine implements CookTimerEngine {
  readonly isSupported = true;

  async ensurePermission(): Promise<boolean> {
    const current = getTimerAuthorizationState();
    if (current === "authorized") return true;
    if (current === "denied") {
      this.showPermissionDeniedAlert();
      return false;
    }

    const next = await requestTimerAuthorization();
    if (next === "authorized") return true;
    if (next === "denied") {
      this.showPermissionDeniedAlert();
    }
    return false;
  }

  async schedule(input: ScheduleTimerInput): Promise<void> {
    await scheduleNativeTimer({
      id: input.id,
      durationSeconds: input.durationSeconds,
      title: input.label,
      recipeName: input.recipeName,
      postAlertSeconds: input.postAlertSeconds ?? 120,
    });
  }

  async pause(id: string): Promise<void> {
    await pauseNativeTimer(id);
  }

  async resume(id: string): Promise<void> {
    await resumeNativeTimer(id);
  }

  async cancel(id: string): Promise<void> {
    await cancelNativeTimer(id);
  }

  async stop(id: string): Promise<void> {
    await stopNativeTimer(id);
  }

  async snooze(id: string, _seconds: number): Promise<void> {
    await snoozeNativeTimer(id);
  }

  async getAll(): Promise<TimerSnapshot[]> {
    return getNativeAlarms();
  }

  subscribe(listener: (snapshots: TimerSnapshot[]) => void): () => void {
    return addNativeAlarmsListener(listener);
  }

  private showPermissionDeniedAlert() {
    Alert.alert(
      "Alarms are disabled",
      "Allow Alarms in Settings so cooking timers can ring reliably, even in Silent Mode or Focus.",
      [
        { text: "Not now", style: "cancel" },
        {
          text: "Open Settings",
          onPress: () => {
            void Linking.openSettings();
          },
        },
      ],
    );
  }
}

class UnsupportedTimerEngine implements CookTimerEngine {
  readonly isSupported = false;

  async ensurePermission(): Promise<boolean> {
    return false;
  }
  async schedule(): Promise<void> {}
  async pause(): Promise<void> {}
  async resume(): Promise<void> {}
  async cancel(): Promise<void> {}
  async stop(): Promise<void> {}
  async snooze(): Promise<void> {}
  async getAll(): Promise<TimerSnapshot[]> {
    return [];
  }
  subscribe(): () => void {
    return () => {};
  }
}

let cachedEngine: CookTimerEngine | null = null;

export function getCookTimerEngine(): CookTimerEngine {
  if (cachedEngine) return cachedEngine;

  if (Platform.OS === "ios" && getTimerAvailability() === "available") {
    cachedEngine = new AlarmKitTimerEngine();
  } else {
    cachedEngine = new UnsupportedTimerEngine();
  }
  return cachedEngine;
}

export function createTimerId(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") {
    return randomUUID.call(globalThis.crypto).toUpperCase();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx"
    .replace(/[xy]/g, (char) => {
      const rand = Math.floor(Math.random() * 16);
      const val = char === "x" ? rand : (rand & 0x3) | 0x8;
      return val.toString(16);
    })
    .toUpperCase();
}
