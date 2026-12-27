import IconButton from "~/components/IconButton";

export function SheetCloseButton({ onPress }: { onPress: () => void }) {
  return (
    <IconButton
      icon="X"
      size="sm"
      accessibilityLabel="Close"
      onPress={onPress}
    />
  );
}

export default SheetCloseButton;
