import type { BottomSheetModal as _BottomSheetModal } from "@gorhom/bottom-sheet";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Platform, View } from "react-native";

import BottomSheetModal from "~/components/BottomSheetModal";
import Button from "~/components/Button";
import StarRating from "~/components/StarRating";
import Text from "~/components/Text";
import { colors } from "~/theme";
import useFetchRecipe from "../hooks/useFetchRecipe";
import recipeKeys from "../recipe.queryKeys";
import { logRecipe } from "../recipe.service";

type Props = {
  recipeId: string | undefined;
  onSave?: () => void;
};

const TODAY = new Date();

const LogRecipe = forwardRef<_BottomSheetModal, Props>(
  ({ recipeId, onSave }, ref) => {
    const innerRef = useRef<_BottomSheetModal>(null);
    useImperativeHandle(ref, () => innerRef.current!);

    const queryClient = useQueryClient();
    const { data } = useFetchRecipe(recipeId);
    const [date, setDate] = React.useState<Date>(
      data?.lastCookedAt ? new Date(data.lastCookedAt) : TODAY,
    );
    const [stars, setStars] = React.useState<number | null>(
      data?.rating ?? null,
    );

    useEffect(() => {
      if (!data) return;
      setDate(data.lastCookedAt ? new Date(data.lastCookedAt) : TODAY);
      setStars(data.rating ?? null);
    }, [data?.id, data?.lastCookedAt, data?.rating]);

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
        innerRef.current?.dismiss();
        onSave?.();
      },
    });

    return (
      <BottomSheetModal ref={innerRef}>
        <Text className="font-display text-3xl mb-1">Log Recipe</Text>
        <Text className="text-base text-gray-700 dark:text-gray-300">
          {data?.name}
        </Text>
        {Platform.OS === "ios" && (
          <View className="flex-row items-center mt-6 mb-6">
            <Text className="text-base dark:text-gray-300">Last made on</Text>
            <DateTimePicker
              value={date}
              mode="date"
              accentColor={colors.primary[500]}
              maximumDate={TODAY}
              onChange={(_event, selectedDate) => {
                setDate(selectedDate || date);
              }}
            />
          </View>
        )}
        <View className="flex-row gap-2">
          <Text className="text-base mb-2 dark:text-gray-300">Rating</Text>
          <StarRating
            initialValue={stars ? stars - 1 : -1}
            onChange={(next) => setStars(next >= 1 && next <= 5 ? next : null)}
          />
        </View>
        <Button
          onPress={() => mutate()}
          loading={isLoading}
          className="mt-auto mb-3"
          size="large"
        >
          Save
        </Button>
      </BottomSheetModal>
    );
  },
);

LogRecipe.displayName = "LogRecipe";

export default LogRecipe;
