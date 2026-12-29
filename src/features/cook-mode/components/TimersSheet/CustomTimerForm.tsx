import { useState } from "react";
import { View } from "react-native";

import Button from "~/components/Button";
import Chip from "~/components/Chip";
import IconButton from "~/components/IconButton";
import InputBase from "~/components/Inputs/TextInputBase";
import Text from "~/components/Text";
import { formatClock } from "../../timerTypes";

const QUICK_MINUTES = [1, 3, 5, 10, 15, 20, 30];

export type CustomTimerFormProps = {
  onStart: (input: {
    durationSeconds: number;
    label: string;
  }) => Promise<boolean>;
  onStarted: () => void;
};

function CustomTimerForm({ onStart, onStarted }: CustomTimerFormProps) {
  const [minutes, setMinutes] = useState(10);
  const [label, setLabel] = useState("");

  async function handleStart() {
    const resolvedLabel = label.trim() || `${minutes} min timer`;
    const ok = await onStart({
      durationSeconds: minutes * 60,
      label: resolvedLabel,
    });
    if (ok) {
      onStarted();
    }
  }

  return (
    <View className="pb-4">
      <View className="mb-4 flex-row flex-wrap gap-2">
        {QUICK_MINUTES.map((m) => {
          const selected = m === minutes;
          return (
            <Chip
              label={`${m}m`}
              value={String(m)}
              key={m}
              isSelected={selected}
              onPress={() => setMinutes(m)}
            />
          );
        })}
      </View>

      <View
        style={{ borderCurve: "continuous" }}
        className="mb-4 flex-row items-center justify-between rounded-2xl border border-border p-3"
      >
        <IconButton
          icon="Minus"
          size="md"
          accessibilityLabel="Decrease minutes"
          className="border border-border"
          onPress={() => setMinutes((prev) => Math.max(1, prev - 1))}
        />
        <View className="items-center">
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className="font-body-bold text-[32px] leading-9 text-foreground"
          >
            {formatClock(minutes * 60)}
          </Text>
          <Text variant="footnote" tone="secondary">
            {minutes} minute{minutes === 1 ? "" : "s"}
          </Text>
        </View>
        <IconButton
          icon="Plus"
          size="md"
          accessibilityLabel="Increase minutes"
          className="border border-border"
          onPress={() => setMinutes((prev) => Math.min(180, prev + 1))}
        />
      </View>

      <InputBase
        label="Label"
        value={label}
        onChangeText={setLabel}
        containerClassName="mb-4"
        onSubmitEditing={handleStart}
        placeholder="e.g. Check oven, Rest pasta"
        accessibilityLabel="Timer label"
      />

      <Button
        label="Start timer"
        icon="Play"
        variant="primary"
        fullWidth
        onPress={handleStart}
      />
    </View>
  );
}

export default CustomTimerForm;
