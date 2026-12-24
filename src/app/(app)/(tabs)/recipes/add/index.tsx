import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import IconButton from "~/components/IconButton";
import InputBase from "~/components/Inputs/TextInputBase";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { isValidUrl } from "~/utils/url";
import { getAppleAIAvailability } from "../../../../../../modules/dish-ai";

export default function Add() {
  const router = useRouter();
  const appTheme = useAppTheme();
  const [error, setError] = useState<string>();
  const [url, setUrl] = useState("");
  const aiAvailability = getAppleAIAvailability();

  function handleImportRecipe() {
    const trimmed = url.trim();
    if (!isValidUrl(trimmed)) {
      setError(
        "Enter a full website address starting with https:// or http://.",
      );
      return;
    }

    setError(undefined);
    router.dismissTo(`/recipes/add/${encodeURIComponent(trimmed)}`);
  }

  return (
    <View className="bg-background px-5 pt-6 gap-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="heading">Add a recipe</Text>
        <IconButton
          icon="X"
          size="sm"
          accessibilityLabel="Close"
          onPress={() => router.back()}
        />
      </View>

      <View className="gap-3">
        <InputBase
          label="From a website"
          labelRight={
            aiAvailability === "available" ? (
              <View className="flex-row items-center gap-1.5">
                <Icon
                  name="Sparkles"
                  size={14}
                  color={appTheme.colors.accent}
                />
                <Text variant="caption" tone="accent">
                  Apple Intelligence ready
                </Text>
              </View>
            ) : null
          }
          placeholder="https://…"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={handleImportRecipe}
          onChangeText={(value) => {
            setUrl(value);
            if (error) setError(undefined);
          }}
          value={url}
          error={error}
          containerClassName="mb-2"
        />

        <Button
          label="Import recipe"
          icon="Download"
          variant="primary"
          fullWidth
          onPress={handleImportRecipe}
        />
      </View>

      <View className="flex-row items-center gap-3 py-1">
        <View className="flex-1 h-px bg-border" />
        <Text variant="caption" tone="secondary">
          or
        </Text>
        <View className="flex-1 h-px bg-border" />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Custom recipe: write it from scratch"
        onPress={() => router.dismissTo("/recipes/add/custom")}
        style={{ borderCurve: "continuous" }}
        className="flex-row items-center gap-3.5 rounded-2xl bg-surface px-4 py-4 min-h-[64px]"
      >
        <Icon name="NotebookPen" size={24} color={appTheme.colors.foreground} />
        <View className="flex-1 gap-0.5">
          <Text variant="body" weight="bold">
            Custom recipe
          </Text>
          <Text variant="caption" tone="secondary">
            Write it from scratch
          </Text>
        </View>
        <Icon name="ChevronRight" size={20} color={appTheme.colors.muted} />
      </Pressable>
    </View>
  );
}
