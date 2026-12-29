import { Host, Picker, Row } from "@expo/ui";
import { View } from "react-native";

import {
  splitDurationSeconds,
  updateDurationUnit,
} from "~/features/cook-mode/timerUtils";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { getNativeDurationPickerView } from "../../../../../modules/dish-timers";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const SECONDS = Array.from({ length: 60 }, (_, i) => i);
const NativeDurationPicker = getNativeDurationPickerView();

export type DurationWheelPickerProps = {
  durationSeconds: number;
  onChangeDuration: (nextSeconds: number) => void;
  enabled?: boolean;
};

function DurationWheelPicker({
  durationSeconds,
  onChangeDuration,
  enabled = true,
}: DurationWheelPickerProps) {
  const appTheme = useAppTheme();

  if (NativeDurationPicker) {
    return (
      <View className="mb-3">
        <NativeDurationPicker
          durationSeconds={durationSeconds}
          enabled={enabled}
          colorScheme={appTheme.colorScheme}
          textColor={appTheme.colors.foreground}
          onDurationChange={(event) =>
            onChangeDuration(event.nativeEvent.durationSeconds)
          }
          style={{ width: "100%", height: 216 }}
        />
      </View>
    );
  }

  const { hours, minutes, seconds } = splitDurationSeconds(durationSeconds);

  return (
    <View className="mb-3">
      <Host
        matchContents={{ vertical: true }}
        colorScheme={appTheme.colorScheme}
        style={{ width: "100%" }}
      >
        <Row alignment="center">
          <Picker
            appearance="wheel"
            enabled={enabled}
            selectedValue={hours}
            testID="timer-picker-hours"
            onValueChange={(value) =>
              onChangeDuration(
                updateDurationUnit(durationSeconds, "hours", Number(value)),
              )
            }
          >
            {HOURS.map((h) => (
              <Picker.Item key={h} label={`${h} hr`} value={h} />
            ))}
          </Picker>

          <Picker
            appearance="wheel"
            enabled={enabled}
            selectedValue={minutes}
            testID="timer-picker-minutes"
            onValueChange={(value) =>
              onChangeDuration(
                updateDurationUnit(durationSeconds, "minutes", Number(value)),
              )
            }
          >
            {MINUTES.map((m) => (
              <Picker.Item key={m} label={`${m} min`} value={m} />
            ))}
          </Picker>

          <Picker
            appearance="wheel"
            enabled={enabled}
            selectedValue={seconds}
            testID="timer-picker-seconds"
            onValueChange={(value) =>
              onChangeDuration(
                updateDurationUnit(durationSeconds, "seconds", Number(value)),
              )
            }
          >
            {SECONDS.map((s) => (
              <Picker.Item key={s} label={`${s} sec`} value={s} />
            ))}
          </Picker>
        </Row>
      </Host>
    </View>
  );
}

export default DurationWheelPicker;
