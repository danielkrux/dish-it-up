import {
  type EventSubscription,
  requireNativeView,
  requireOptionalNativeModule,
} from "expo";
import type { ComponentType } from "react";
import { Platform, type ViewProps } from "react-native";

export type TimerAvailability = "available" | "unsupportedOS" | "unavailable" | "nativeModuleMissing";

export type TimerAuthorizationState =
  | "authorized"
  | "denied"
  | "notDetermined"
  | "unsupportedOS"
  | "unavailable"
  | "nativeModuleMissing";

export type NativeAlarmState = "scheduled" | "countdown" | "paused" | "alerting";

export type NativeAlarmSnapshot = {
  id: string;
  state: NativeAlarmState;
  preAlertSeconds: number | null;
  postAlertSeconds: number | null;
};

export type ScheduleNativeTimerInput = {
  id: string;
  durationSeconds: number;
  title: string;
  recipeName: string;
  postAlertSeconds?: number;
};

type DishTimersEvents = {
  onAlarmsChanged(event: { alarms: NativeAlarmSnapshot[] }): void;
};

type DishTimersNativeModule = {
  getAvailability(): TimerAvailability;
  getAuthorizationState(): TimerAuthorizationState;
  requestAuthorization(): Promise<TimerAuthorizationState>;
  scheduleTimer(
    id: string,
    durationSeconds: number,
    title: string,
    recipeName: string,
    postAlertSeconds: number | null
  ): Promise<NativeAlarmSnapshot>;
  pauseTimer(id: string): Promise<void>;
  resumeTimer(id: string): Promise<void>;
  cancelTimer(id: string): Promise<void>;
  stopTimer(id: string): Promise<void>;
  snoozeTimer(id: string): Promise<void>;
  getAlarms(): Promise<NativeAlarmSnapshot[]>;
  addListener<EventName extends keyof DishTimersEvents>(
    eventName: EventName,
    listener: DishTimersEvents[EventName]
  ): EventSubscription;
};

const nativeModule =
  Platform.OS === "ios"
    ? requireOptionalNativeModule<DishTimersNativeModule>("DishTimers")
    : null;

export function getTimerAvailability(): TimerAvailability {
  if (!nativeModule) return "nativeModuleMissing";
  try {
    return nativeModule.getAvailability();
  } catch {
    return "unavailable";
  }
}

export function getTimerAuthorizationState(): TimerAuthorizationState {
  if (!nativeModule) return "nativeModuleMissing";
  try {
    return nativeModule.getAuthorizationState();
  } catch {
    return "unavailable";
  }
}

export async function requestTimerAuthorization(): Promise<TimerAuthorizationState> {
  if (!nativeModule) return "nativeModuleMissing";
  return nativeModule.requestAuthorization();
}

export async function scheduleNativeTimer(
  input: ScheduleNativeTimerInput
): Promise<NativeAlarmSnapshot> {
  if (!nativeModule) {
    throw new Error("DishTimers native module is not available in this build.");
  }
  return nativeModule.scheduleTimer(
    input.id,
    input.durationSeconds,
    input.title,
    input.recipeName,
    input.postAlertSeconds ?? null
  );
}

export async function pauseNativeTimer(id: string): Promise<void> {
  if (!nativeModule) return;
  await nativeModule.pauseTimer(id);
}

export async function resumeNativeTimer(id: string): Promise<void> {
  if (!nativeModule) return;
  await nativeModule.resumeTimer(id);
}

export async function cancelNativeTimer(id: string): Promise<void> {
  if (!nativeModule) return;
  await nativeModule.cancelTimer(id);
}

export async function stopNativeTimer(id: string): Promise<void> {
  if (!nativeModule) return;
  await nativeModule.stopTimer(id);
}

export async function snoozeNativeTimer(id: string): Promise<void> {
  if (!nativeModule) return;
  await nativeModule.snoozeTimer(id);
}

export async function getNativeAlarms(): Promise<NativeAlarmSnapshot[]> {
  if (!nativeModule) return [];
  return nativeModule.getAlarms();
}

export function addNativeAlarmsListener(
  listener: (alarms: NativeAlarmSnapshot[]) => void
): () => void {
  if (!nativeModule) {
    return () => {};
  }
  const subscription = nativeModule.addListener("onAlarmsChanged", (event) => {
    listener(Array.isArray(event?.alarms) ? event.alarms : []);
  });
  return () => {
    subscription.remove();
  };
}

export type DishDurationPickerViewProps = ViewProps & {
  durationSeconds: number;
  enabled?: boolean;
  colorScheme?: "light" | "dark";
  textColor?: string;
  onDurationChange?: (event: {
    nativeEvent: { durationSeconds: number };
  }) => void;
};

type ExpoGlobalWithViewConfig = {
  getViewConfig?: (moduleName: string, viewName?: string) => unknown;
};

const DURATION_PICKER_VIEW_NAME = "DishDurationPickerView";

let cachedDurationPickerView: ComponentType<DishDurationPickerViewProps> | null =
  null;

export function isNativeDurationPickerAvailable(): boolean {
  if (Platform.OS !== "ios" || !nativeModule) return false;
  const expoGlobal = (globalThis as { expo?: ExpoGlobalWithViewConfig }).expo;
  if (typeof expoGlobal?.getViewConfig !== "function") return false;
  try {
    return (
      expoGlobal.getViewConfig("DishTimers", DURATION_PICKER_VIEW_NAME) != null
    );
  } catch {
    return false;
  }
}

export function getNativeDurationPickerView(): ComponentType<DishDurationPickerViewProps> | null {
  if (!isNativeDurationPickerAvailable()) return null;
  if (!cachedDurationPickerView) {
    cachedDurationPickerView = requireNativeView<DishDurationPickerViewProps>(
      "DishTimers",
      DURATION_PICKER_VIEW_NAME
    );
  }
  return cachedDurationPickerView;
}
