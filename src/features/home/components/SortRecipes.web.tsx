import React from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "~/components/ContextMenu/ContextMenu.web";
import Icon from "~/components/Icon";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import useSortRecipes from "../hooks/useSortRecipes";

function SortRecipes() {
  const appTheme = useAppTheme();
  const { sortOptions, handleSort, s, DEFAULT_SORT } = useSortRecipes({
    onSortComplete: () => {},
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="mt-2">
        <Text variant="caption" tone="secondary" weight="bold">
          Sort
        </Text>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={s ?? DEFAULT_SORT}>
          {sortOptions.map((sortItem) => (
            <DropdownMenuRadioItem
              key={sortItem.value}
              value={sortItem.value}
              onClick={() => handleSort(sortItem.value)}
            >
              <Icon
                name={sortItem.icon}
                size={16}
                color={appTheme.colors.foreground}
                className="mr-2"
              />
              {sortItem.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default SortRecipes;
