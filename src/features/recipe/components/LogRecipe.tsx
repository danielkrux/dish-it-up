import DateTimePicker from "@react-native-community/datetimepicker";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useState } from "react";
import { Platform, TextInput, View } from "react-native";

import { FormSheet } from "~/components/FormSheet";
import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { fontFamilies } from "~/theme/typography";
import useFetchRecipe from "../hooks/useFetchRecipe";
import recipeKeys from "../recipe.queryKeys";
import { logRecipe } from "../recipe.service";

export type LogRecipeProps = {
  open: boolean;
  onDismiss: () => void;
  recipeId: string | undefined;
  onSave?: () => void;
};

function toIsoDate(value: Date): string {
  return format(value, "yyyy-MM-dd");
}

function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed = new Date(year, month, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function LogRecipe({
  open,
  onDismiss,
  recipeId,
  onSave,
}: LogRecipeProps) {
  const appTheme = useAppTheme();
  const queryClient = useQueryClient();
  const { data } = useFetchRecipe(recipeId);
  const [date, setDate] = useState<Date>(() => new Date());
  const [dateText, setDateText] = useState<string>(() => toIsoDate(new Date()));
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);
  const [stars, setStars] = useState<number | null>(null);
  const [prevSessionKey, setPrevSessionKey] = useState<string | null>(null);

  const sessionKey = open
    ? `${recipeId ?? ""}|${data?.id ?? ""}|${data?.lastCookedAt ?? ""}|${data?.rating ?? ""}`
    : null;

  if (sessionKey !== prevSessionKey) {
    setPrevSessionKey(sessionKey);
    if (open) {
      const initialDate = data?.lastCookedAt
        ? new Date(data.lastCookedAt)
        : new Date();
      const safeDate = Number.isNaN(initialDate.getTime())
        ? new Date()
        : initialDate;
      setDate(safeDate);
      setDateText(toIsoDate(safeDate));
      setStars(data?.rating ?? null);
      setShowAndroidPicker(false);
    }
  }

  const { mutate, isLoading } = useMutation({
    mutationFn: () => {
      if (!recipeId) throw new Error("No recipe selected");
      const validRating =
        stars !== null && stars >= 1 && stars <= 5 ? stars : undefined;
      return logRecipe(recipeId, {
        cookedAt: date.toISOString(),
        rating: validRating,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(recipeKeys.all);
      queryClient.invalidateQueries(recipeKeys.lastMade());
      onDismiss();
      onSave?.();
    },
  });

  const today = new Date();
  const webDateValid =
    Platform.OS !== "web" || Boolean(parseLocalDate(dateText));

  return (
    <FormSheet
      name="log-recipe"
      open={open}
      onDismiss={onDismiss}
      title="Log recipe"
      subtitle={data?.name}
      submitLabel="Save"
      submitting={isLoading}
      submitDisabled={!recipeId || !webDateValid}
      onSubmit={() => mutate()}
    >
      <View className="gap-6 pb-2">
        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-3 min-h-[48px]">
            <Text variant="body" weight="bold">
              Last made on
            </Text>
            {Platform.OS === "ios" ? (
              <DateTimePicker
                value={date}
                mode="date"
                accentColor={appTheme.colors.primary}
                maximumDate={today}
                themeVariant={appTheme.colorScheme}
                onChange={(_event, selectedDate) => {
                  if (selectedDate) {
                    setDate(selectedDate);
                    setDateText(toIsoDate(selectedDate));
                  }
                }}
              />
            ) : Platform.OS === "android" ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Last made on ${format(date, "d MMM yyyy")}`}
                onPress={() => setShowAndroidPicker(true)}
                className="flex-row items-center gap-2 rounded-xl bg-surface px-4 min-h-[44px]"
              >
                <Icon
                  name="CalendarDays"
                  size={17}
                  color={appTheme.colors.muted}
                />
                <Text variant="body">{format(date, "d MMM yyyy")}</Text>
              </Pressable>
            ) : null}
          </View>

          {Platform.OS === "android" && showAndroidPicker ? (
            <DateTimePicker
              value={date}
              mode="date"
              maximumDate={today}
              onChange={(_event, selectedDate) => {
                setShowAndroidPicker(false);
                if (selectedDate) {
                  setDate(selectedDate);
                  setDateText(toIsoDate(selectedDate));
                }
              }}
            />
          ) : null}

          {Platform.OS === "web" ? (
            <TextInput
              accessibilityLabel="Last made on (YYYY-MM-DD)"
              value={dateText}
              onChangeText={(value) => {
                setDateText(value);
                const parsed = parseLocalDate(value);
                if (parsed) setDate(parsed);
              }}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={appTheme.colors.muted}
              style={{
                minHeight: 48,
                borderRadius: 15,
                paddingHorizontal: 14,
                backgroundColor: appTheme.colors.surface,
                color: appTheme.colors.foreground,
                fontFamily: fontFamilies.body,
                fontSize: 16,
              }}
            />
          ) : null}
        </View>

        <View className="gap-2">
          <Text variant="body" weight="bold">
            Rating · optional
          </Text>
          <View className="flex-row items-center gap-1">
            {[1, 2, 3, 4, 5].map((score) => {
              const filled = score <= (stars ?? 0);
              return (
                <Pressable
                  key={score}
                  haptic="selection"
                  accessibilityRole="button"
                  accessibilityLabel={`${score} star${score === 1 ? "" : "s"}`}
                  accessibilityState={{ selected: stars === score }}
                  onPress={() => setStars((prev) => (prev === score ? null : score))}
                  className="w-11 h-11 rounded-full items-center justify-center"
                >
                  <Icon
                    name="Star"
                    size={28}
                    color={
                      filled
                        ? appTheme.colors.accent
                        : appTheme.colors.border
                    }
                    fill={filled ? appTheme.colors.accent : "none"}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </FormSheet>
  );
}

export default LogRecipe;
