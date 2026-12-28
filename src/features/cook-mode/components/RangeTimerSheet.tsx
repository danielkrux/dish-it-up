import { View } from "react-native";

import Button from "~/components/Button";
import { Pressable } from "~/components/Pressable";
import { Sheet } from "~/components/Sheet";
import Text from "~/components/Text";
import { cn } from "~/utils/tailwind";
import type { RangeTimerDraft } from "../timerTypes";

export type RangeTimerSheetProps = {
  open: boolean;
  draft: RangeTimerDraft | null;
  onSelectMinutes: (minutes: number) => void;
  onConfirm: () => void;
  onDismiss: () => void;
};

function RangeTimerSheet({
  open,
  draft,
  onSelectMinutes,
  onConfirm,
  onDismiss,
}: RangeTimerSheetProps) {
  const choices = draft?.timer.choices ?? [];
  const selectedMinutes = draft?.selectedMinutes ?? 1;

  return (
    <Sheet
      name="cook-range-timer"
      open={open && draft !== null}
      onDismiss={onDismiss}
      title={draft?.timer.label}
      subtitle={
        draft ? `Choose duration from step (${draft.timer.matchText})` : undefined
      }
    >
      <View className="pb-4">
        <View className="mb-5 flex-row gap-2.5">
          {choices.map((minutes) => {
            const selected = minutes === selectedMinutes;
            return (
              <Pressable
                key={minutes}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={`${minutes} minutes`}
                accessibilityState={{ selected }}
                onPress={() => onSelectMinutes(minutes)}
                pressedOpacity={0.8}
                style={{ borderCurve: "continuous" }}
                className={cn(
                  "min-h-[54px] flex-1 items-center justify-center rounded-2xl border",
                  selected
                    ? "border-primary bg-primary/15"
                    : "border-border bg-surface",
                )}
              >
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className={cn(
                    "font-body-bold text-[16px]",
                    selected ? "text-accent" : "text-foreground",
                  )}
                >
                  {minutes} min
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Button
          label={`Start ${selectedMinutes}:00`}
          icon="Play"
          variant="primary"
          fullWidth
          onPress={onConfirm}
        />
      </View>
    </Sheet>
  );
}

export default RangeTimerSheet;
