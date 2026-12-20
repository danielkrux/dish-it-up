import { useState } from "react";
import {
  StyleSheet,
  TextInput,
  type TextInputKeyPressEvent,
  type TextInputSubmitEditingEvent,
  View,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";

import theme, { colors } from "~/theme";
import { nanoid } from "~/utils/random";
import Chip, { type ChipData } from "../Chip";
import Label from "./Label";
import type { InputBaseProps } from "./TextInputBase";

type ChipInputProps = Omit<InputBaseProps, "value"> & {
  onAdd?: (value: ChipData) => void;
  onRemove?: (value: ChipData) => void;
  data?: ChipData[];
  label: string;
  value?: ChipData[];
  className?: string;
};

function isSameChip(a: ChipData, b: ChipData): boolean {
  if (a.value && b.value && a.value === b.value) return true;
  const aLabel = a.label?.trim().toLowerCase();
  const bLabel = b.label?.trim().toLowerCase();
  return Boolean(aLabel && bLabel && aLabel === bLabel);
}

function ChipInput({
  onAdd,
  onRemove,
  data,
  value = [],
  label,
  className,
}: ChipInputProps) {
  const [inputValue, setInputValue] = useState("");

  function handleSuggestionPress(chipValue: string) {
    const item = data?.find((entry) => entry.value === chipValue);
    if (!item) return;

    if (value.some((entry) => isSameChip(entry, item))) {
      onRemove?.(item);
    } else {
      onAdd?.(item);
    }
  }

  function handleSelectChipPress(chipValue: string) {
    const item = value.find((entry) => entry.value === chipValue);
    if (!item) return;

    onRemove?.(item);
  }

  function handleAddChip(e: TextInputSubmitEditingEvent) {
    const trimmed = e.nativeEvent.text.trim();
    if (!trimmed) return;
    onAdd?.({ label: trimmed, value: nanoid() });
    setInputValue("");
  }

  function handleKeyPress(e: TextInputKeyPressEvent) {
    if (e.nativeEvent.key === Key.Backspace && inputValue.length === 0) {
      const lastItem = value[value.length - 1];
      if (lastItem) onRemove?.(lastItem);
    }
  }

  return (
    <View className={className}>
      <Label>{label}</Label>
      <View className="mt-0 flex-row flex-wrap gap-1 rounded-lg items-center py-1 bg-gray-50 border border-gray-100 dark:bg-gray-900 dark:border-gray-800 pl-1.5">
        {value.map((item, i) => (
          <Chip
            key={item.value || `${item.label}-${i}`}
            {...item}
            onPress={handleSelectChipPress}
            isSelected
          />
        ))}
        <TextInput
          blurOnSubmit={false}
          value={inputValue}
          onChangeText={setInputValue}
          onSubmitEditing={handleAddChip}
          onKeyPress={handleKeyPress}
          placeholder="Create category..."
          placeholderTextColor={colors.gray[500]}
          cursorColor={colors.primary[500]}
          selectionColor={colors.primary[500]}
          className="flex-1 font-body text-sm mr-1 py-1 ml-2"
        />
      </View>
      <ScrollView
        showsHorizontalScrollIndicator={false}
        horizontal
        contentContainerStyle={styles.suggestions}
      >
        {data?.map((item, i) => {
          if (value.some((entry) => isSameChip(entry, item))) return null;

          return (
            <Chip
              key={item.value || `${item.label}-${i}`}
              {...item}
              onPress={handleSuggestionPress}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

export default ChipInput;

const styles = StyleSheet.create({
  suggestions: {
    marginTop: 4,
    gap: theme.spacing.xs / 2,
  },
});

export enum Key {
  Backspace = "Backspace",
}
