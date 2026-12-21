import type React from "react";
import { useState } from "react";
import {
  type StyleProp,
  TextInput,
  View,
  type ViewStyle,
} from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { fontFamilies } from "~/theme/typography";
import { cn } from "~/utils/tailwind";

export type SearchBarProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  rightAction?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  className?: string;
};

export function SearchBar({
  placeholder,
  value,
  onChangeText,
  rightAction,
  style,
  className,
}: SearchBarProps) {
  const appTheme = useAppTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View
      className={cn(
        "flex-row items-center rounded-2xl bg-surface min-h-[48px] pl-3.5 pr-1.5 gap-2.5",
        className,
      )}
      style={[
        {
          borderCurve: "continuous",
          borderWidth: 1.5,
          borderColor: focused ? appTheme.colors.primary : "transparent",
        },
        style,
      ]}
    >
      <Icon name="Search" size={20} color={appTheme.colors.muted} />
      <TextInput
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={appTheme.colors.muted}
        selectionColor={appTheme.colors.primary}
        cursorColor={appTheme.colors.primary}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={{
          flex: 1,
          minHeight: 44,
          paddingVertical: 0,
          fontSize: 16,
          fontFamily: fontFamilies.body,
          color: appTheme.colors.foreground,
        }}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText("")}
          className="w-10 h-10 items-center justify-center rounded-full"
        >
          <Icon name="X" size={18} color={appTheme.colors.muted} />
        </Pressable>
      ) : null}
      {rightAction ? (
        <View className="flex-row items-center pl-1 border-l border-border">
          {rightAction}
        </View>
      ) : null}
    </View>
  );
}

export default SearchBar;
