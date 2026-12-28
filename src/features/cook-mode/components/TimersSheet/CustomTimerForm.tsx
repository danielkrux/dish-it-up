import { useState } from "react";
import { TextInput, View } from "react-native";

import Button from "~/components/Button";
import IconButton from "~/components/IconButton";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { fontFamilies } from "~/theme/typography";
import { cn } from "~/utils/tailwind";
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
  const appTheme = useAppTheme();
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
            <Pressable
              key={m}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={`${m} minutes`}
              accessibilityState={{ selected }}
              onPress={() => setMinutes(m)}
              pressedOpacity={0.8}
              className={cn(
                "h-9 items-center justify-center rounded-full border px-3.5",
                selected
                  ? "border-primary bg-primary"
                  : "border-border bg-surface",
              )}
            >
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                className={cn(
                  "font-body-bold text-[13px]",
                  selected ? "text-on-primary" : "text-foreground",
                )}
              >
                {m}m
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View
        style={{ borderCurve: "continuous" }}
        className="mb-4 flex-row items-center justify-between rounded-2xl border border-border bg-surface p-3"
      >
        <IconButton
          icon="Minus"
          size="md"
          accessibilityLabel="Decrease minutes"
          className="border border-border bg-background"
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
          className="border border-border bg-background"
          onPress={() => setMinutes((prev) => Math.min(180, prev + 1))}
        />
      </View>

      <Text
        variant="footnote"
        weight="bold"
        tone="secondary"
        className="mb-1.5"
      >
        Label (optional)
      </Text>
      <TextInput
        accessibilityLabel="Timer label"
        value={label}
        onChangeText={setLabel}
        placeholder="e.g. Check oven, Rest pasta"
        placeholderTextColor={appTheme.colors.muted}
        returnKeyType="done"
        onSubmitEditing={() => {
          void handleStart();
        }}
        style={{
          minHeight: 46,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: appTheme.colors.border,
          backgroundColor: appTheme.colors.surface,
          color: appTheme.colors.foreground,
          paddingHorizontal: 14,
          fontFamily: fontFamilies.body,
          fontSize: 15,
          marginBottom: 20,
        }}
      />

      <Button
        label="Start timer"
        icon="Play"
        variant="primary"
        fullWidth
        onPress={() => {
          void handleStart();
        }}
      />
    </View>
  );
}

export default CustomTimerForm;
