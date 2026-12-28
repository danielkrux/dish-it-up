import { View } from "react-native";

import Button from "~/components/Button";
import IconButton from "~/components/IconButton";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { cn } from "~/utils/tailwind";
import CookMenuButton from "./CookMenuButton";

export type CookHeaderProps = {
  recipeName?: string;
  currentIndex: number;
  totalSteps: number;
  timersEnabled: boolean;
  timerCount: number;
  onExit: () => void;
  onJumpToStep: (index: number) => void;
  onOpenTimers: () => void;
  onFinishCooking: () => void;
};

function CookHeader({
  recipeName,
  currentIndex,
  totalSteps,
  timersEnabled,
  timerCount,
  onExit,
  onJumpToStep,
  onOpenTimers,
  onFinishCooking,
}: CookHeaderProps) {
  const stepIndices = Array.from({ length: totalSteps }, (_, i) => i);

  return (
    <View>
      <View className="flex-row items-center justify-between gap-2 px-5 pb-2">
        <IconButton
          icon="X"
          size="md"
          accessibilityLabel="Exit cooking"
          onPress={onExit}
        />

        <Text
          variant="body"
          weight="bold"
          numberOfLines={1}
          style={{ fontVariant: ["tabular-nums"] }}
          className="flex-1 text-center"
        >
          {totalSteps > 0
            ? `Step ${currentIndex + 1} of ${totalSteps}`
            : (recipeName ?? "Cooking")}
        </Text>

        {timersEnabled ? (
          <CookMenuButton
            timerCount={timerCount}
            onOpenTimers={onOpenTimers}
            onFinishCooking={onFinishCooking}
          />
        ) : (
          <Button
            label="Done"
            size="sm"
            variant="ghost"
            fullWidth={false}
            onPress={onFinishCooking}
          />
        )}
      </View>

      {totalSteps > 0 ? (
        <View className="mx-5 mt-2 mb-4 flex-row items-center gap-1">
          {stepIndices.map((idx) => {
            const filled = idx <= currentIndex;
            return (
              <Pressable
                key={idx}
                accessibilityRole="button"
                accessibilityLabel={`Jump to step ${idx + 1}`}
                accessibilityState={{ selected: idx === currentIndex }}
                hitSlop={{ top: 10, bottom: 10 }}
                onPress={() => onJumpToStep(idx)}
                pressedOpacity={0.75}
                className={cn(
                  "h-[5px] flex-1 rounded-full",
                  filled ? "bg-primary" : "bg-surface",
                )}
              />
            );
          })}
        </View>
      ) : (
        <View className="mx-5 mt-2 mb-4 h-[5px] rounded-full bg-surface" />
      )}
    </View>
  );
}

export default CookHeader;
