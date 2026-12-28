import { View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { type CookTimer, formatShortClock } from "../timerTypes";

export type TimerStripProps = {
  leadTimer: CookTimer;
  totalCount: number;
  onPress: () => void;
};

function TimerStrip({ leadTimer, totalCount, onPress }: TimerStripProps) {
  const appTheme = useAppTheme();
  const isPaused = leadTimer.status === "paused";
  const subtitleParts = [leadTimer.recipeName];
  if (isPaused) subtitleParts.push("Paused");
  if (totalCount > 1) subtitleParts.push(`${totalCount} timers`);

  return (
    <Pressable
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={`${leadTimer.label}, ${formatShortClock(leadTimer.remainingSeconds)} remaining. Open timers`}
      onPress={onPress}
      pressedOpacity={0.75}
      className="mx-5 min-h-[56px] flex-row items-center gap-2.5 border-t border-border py-2"
    >
      <Icon
        name={isPaused ? "Pause" : "Timer"}
        size={19}
        strokeWidth={2}
        color={appTheme.colors.accent}
      />
      <View className="flex-1 min-w-0">
        <Text
          numberOfLines={2}
          className="font-body-bold text-[15px] leading-5 text-accent"
        >
          {leadTimer.label}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={1}>
          {subtitleParts.join(" · ")}
        </Text>
      </View>
      <Text
        style={{ fontVariant: ["tabular-nums"] }}
        className="font-body-bold text-[24px] leading-7 text-accent"
      >
        {formatShortClock(leadTimer.remainingSeconds)}
      </Text>
      <Icon name="ChevronRight" size={17} color={appTheme.colors.accent} />
    </Pressable>
  );
}

export default TimerStrip;
