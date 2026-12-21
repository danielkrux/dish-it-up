import { useState } from "react";
import {
  Pressable,
  type StyleProp,
  TextInput,
  View,
  type ViewStyle,
} from "react-native";

import Icon from "~/components/Icon";
import { useThemeConfig } from "~/hooks/useThemeConfig";
import { colors } from "~/theme";

export type SearchBarProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  style?: StyleProp<ViewStyle>;
  className?: string;
};

export function SearchBar({
  placeholder,
  value,
  onChangeText,
  style,
  className,
}: SearchBarProps) {
  const theme = useThemeConfig();
  const [focused, setFocused] = useState(false);

  return (
    <View
      className={className}
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingLeft: 12,
          paddingRight: value ? 0 : 12,
          backgroundColor: theme.dark ? colors.gray[900] : colors.white,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: theme.dark ? colors.gray[800] : colors.gray[200],
          outlineColor: theme.colors.primary,
          outlineWidth: focused ? 2 : 0,
        },
        style,
      ]}
    >
      <Icon
        name="Search"
        size={20}
        className="text-gray-900 dark:text-gray-100"
      />
      <TextInput
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.gray[500]}
        selectionColor={theme.colors.primary}
        cursorColor={theme.colors.primary}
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
          padding: 0,
          fontSize: 16,
          fontFamily: "Body",
          color: theme.colors.text,
        }}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText("")}
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            name="CircleX"
            size={18}
            className="text-gray-500 dark:text-gray-400"
          />
        </Pressable>
      )}
    </View>
  );
}

export default SearchBar;
