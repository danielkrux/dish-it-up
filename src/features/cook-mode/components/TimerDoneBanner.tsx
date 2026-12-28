import { View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import type { CookTimer } from "../timerTypes";

export type TimerDoneBannerProps = {
  doneTimers: CookTimer[];
  onJumpToTimer: (timer: CookTimer) => void;
  onSnooze: (timer: CookTimer) => void;
  onDismiss: (timer: CookTimer) => void;
};

function TimerDoneBanner({
  doneTimers,
  onJumpToTimer,
  onSnooze,
  onDismiss,
}: TimerDoneBannerProps) {
  const appTheme = useAppTheme();
  const primary = doneTimers[0];
  if (!primary) return null;

  const extraCount = doneTimers.length - 1;
  const subtitle = [
    primary.recipeName,
    extraCount > 0 ? `+${extraCount} more` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View
      accessibilityRole="alert"
      style={{ borderCurve: "continuous" }}
      className="mx-4 mb-2 rounded-2xl bg-ready p-3"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${primary.label} done. Tap to view step`}
        onPress={() => onJumpToTimer(primary)}
        pressedOpacity={0.82}
        className="flex-row items-center gap-2.5"
      >
        <View
          style={{ backgroundColor: `${appTheme.colors.onReady}1F` }}
          className="h-8 w-8 shrink-0 items-center justify-center rounded-full"
        >
          <Icon
            name="Bell"
            size={16}
            strokeWidth={2.3}
            color={appTheme.colors.onReady}
          />
        </View>
        <View className="flex-1 min-w-0">
          <Text
            numberOfLines={1}
            style={{ color: appTheme.colors.onReady }}
            className="font-body-bold text-[14px] leading-5"
          >
            {primary.label} · Done
          </Text>
          <Text
            numberOfLines={1}
            style={{ color: appTheme.colors.onReady, opacity: 0.88 }}
            className="font-body text-[12px] leading-4"
          >
            {subtitle}
          </Text>
        </View>
      </Pressable>

      <View className="mt-2.5 flex-row gap-2">
        <Pressable
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel="Add 2 minutes"
          onPress={() => onSnooze(primary)}
          pressedOpacity={0.8}
          style={{
            borderCurve: "continuous",
            backgroundColor: `${appTheme.colors.onReady}1A`,
          }}
          className="min-h-[40px] flex-1 items-center justify-center rounded-xl"
        >
          <Text
            style={{ color: appTheme.colors.onReady }}
            className="font-body-bold text-[13px] leading-4"
          >
            +2 min
          </Text>
        </Pressable>

        <Pressable
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel="Dismiss timer"
          onPress={() => onDismiss(primary)}
          pressedOpacity={0.82}
          style={{ borderCurve: "continuous" }}
          className="min-h-[40px] flex-1 items-center justify-center rounded-xl bg-on-ready"
        >
          <Text
            style={{ color: appTheme.colors.ready }}
            className="font-body-bold text-[13px] leading-4"
          >
            Dismiss
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export default TimerDoneBanner;
