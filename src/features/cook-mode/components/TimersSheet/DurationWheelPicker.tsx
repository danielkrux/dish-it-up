import { Host, Picker, Row } from "@expo/ui";
import { View } from "react-native";

import Text from "~/components/Text";
import {
  splitDurationSeconds,
  updateDurationUnit,
} from "~/features/cook-mode/timerUtils";
import { useAppTheme } from "~/hooks/useThemeConfig";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const SECONDS = Array.from({ length: 60 }, (_, i) => i);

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
  const { hours, minutes, seconds } = splitDurationSeconds(durationSeconds);

  return (
    <View className="mb-3">
      <View className="mb-1 flex-row">
        <Text variant="footnote" tone="secondary" className="flex-1 text-center">
          Hours
        </Text>
        <Text variant="footnote" tone="secondary" className="flex-1 text-center">
          Min
        </Text>
        <Text variant="footnote" tone="secondary" className="flex-1 text-center">
          Sec
        </Text>
      </View>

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
