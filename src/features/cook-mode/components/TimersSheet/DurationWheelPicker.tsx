import { Host, Picker, Row } from "@expo/ui";
import { Text } from "@expo/ui/swift-ui";
import { View } from "react-native";

import {
  splitDurationSeconds,
  updateDurationUnit,
} from "~/features/cook-mode/timerUtils";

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
  const { hours, minutes, seconds } = splitDurationSeconds(durationSeconds);

  return (
    <View className="mb-3">
      <Host matchContents={{ vertical: true }} style={{ width: "100%" }}>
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
              <Picker.Item key={h} label={`${h}`} value={h} />
            ))}
          </Picker>
          <Text>hours</Text>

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
              <Picker.Item key={m} label={`${m}`} value={m} />
            ))}
          </Picker>
          <Text>min</Text>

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
              <Picker.Item key={s} label={`${s}`} value={s} />
            ))}
          </Picker>
          <Text>sec</Text>
        </Row>
      </Host>
    </View>
  );
}

export default DurationWheelPicker;
