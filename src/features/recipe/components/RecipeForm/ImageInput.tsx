import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import IconButton from "~/components/IconButton";
import Label from "~/components/Inputs/Label";
import ScrollView from "~/components/ScrollView";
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

  if (!images.length) {
    return null;
  }

  return (
    <View className="mb-5">
      <Label className="mb-2">Photos</Label>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3 pt-1 items-end"
      >
        {images.map((uri, index) => (
          <View key={`${uri}-${index}`} className="relative">
            <Image
              style={{ borderCurve: "continuous" }}
              className={
                index === 0
                  ? "w-36 h-28 rounded-2xl bg-surface"
                  : "w-24 h-24 rounded-2xl bg-surface"
              }
              source={uri}
            />
            <IconButton
              icon="X"
              size="small"
              accessibilityLabel={`Remove photo ${index + 1}`}
              onPress={() => removeImage(index)}
              className="absolute top-1.5 right-1.5 bg-background/90"
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export default ImageInput;
