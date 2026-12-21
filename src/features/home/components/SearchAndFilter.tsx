import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";

import { SearchBar } from "~/components/SearchBar";
import Text from "~/components/Text";
import useFilterRecipes from "~/features/home/hooks/useFilterRecipes";
import type { HomeSearchParams } from "~/features/home/types";
import { useThemeConfig } from "~/hooks/useThemeConfig";
import { colors } from "~/theme";
import { cn } from "~/utils/tailwind";

type SearchAndFilterProps = {
  className?: string;
  contentPaddingHorizontal?: number;
};

function SearchAndFilter({
  className,
  contentPaddingHorizontal,
}: SearchAndFilterProps) {
  const router = useRouter();
  const theme = useThemeConfig();
  const { q } = useLocalSearchParams<HomeSearchParams>();
  const query = typeof q === "string" ? q : "";

  const filter = useFilterRecipes();

  function handleChangeQuery(text: string) {
    router.setParams({ q: text || undefined });
  }

  return (
    <View className={cn("gap-2", className)}>
      <SearchBar
        placeholder="Search recipes"
        value={query}
        onChangeText={handleChangeQuery}
        style={
          contentPaddingHorizontal
            ? { marginHorizontal: contentPaddingHorizontal }
            : undefined
        }
      />
      {filter.data && filter.data.length > 1 && (
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: 8,
            alignItems: "center",
            paddingVertical: 4,
            paddingHorizontal: contentPaddingHorizontal ?? 0,
          }}
        >
          {filter.data.map((category) => {
            const selected = filter.isSelected(category);

            return (
              <Pressable
                key={category.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                hitSlop={4}
                onPress={() => filter.onFilter(category)}
                style={{
                  backgroundColor: selected
                    ? theme.colors.primary
                    : theme.dark
                      ? colors.gray[900]
                      : colors.gray[50],
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 24,
                  borderWidth: 1,
                  borderColor: selected
                    ? theme.colors.primary
                    : theme.dark
                      ? colors.gray[800]
                      : colors.gray[200],
                }}
              >
                <Text
                  className={cn(
                    "text-sm font-body-bold",
                    selected
                      ? "text-white dark:text-gray-950"
                      : "text-gray-900 dark:text-gray-100",
                  )}
                >
                  {category.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

export default SearchAndFilter;
