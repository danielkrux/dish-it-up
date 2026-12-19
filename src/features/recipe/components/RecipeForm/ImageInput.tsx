import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import IconButton from "~/components/IconButton";
import Label from "~/components/Inputs/Label";
import ScrollView from "~/components/ScrollView";
import Text from "~/components/Text";
import { isTruthy } from "~/utils/typescript";

export type ImageInputProps = {
  initialImages?: (string | null | undefined)[];
  onChange: (images: string[]) => void;
};

/** Displays imported remote recipe images and allows removing them. */
function ImageInput({ initialImages = [], onChange }: ImageInputProps) {
  const [images, setImages] = useState<string[]>(
    initialImages.filter(isTruthy),
  );

  function removeImage(index: number) {
    const next = images.filter((_, i) => i !== index);
    setImages(next);
    onChange(next);
  }

  return (
    <View className="mb-4">
      <Label className="mt-1 mb-1">Images</Label>
      {images.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="pl-2 gap-4 pt-2 items-end"
        >
          {images.map((uri, index) => (
            <View key={`${uri}-${index}`}>
              <Image
                className={index === 0 ? "w-32 h-32 rounded" : "w-24 h-24 rounded"}
                source={uri}
              />
              <IconButton
                icon="Minus"
                onPress={() => removeImage(index)}
                className="absolute bg-acapulco-200 top-[-7.5px] left-[-7.5px]"
              />
            </View>
          ))}
        </ScrollView>
      ) : (
        <Text className="text-xs text-gray-400 dark:text-gray-500">
          Imported recipe images appear here. Custom photo uploads will return
          in a future update.
        </Text>
      )}
    </View>
  );
}

export default ImageInput;
