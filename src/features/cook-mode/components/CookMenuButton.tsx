import Button from "~/components/Button";

export type CookMenuButtonProps = {
  timerCount: number;
  onOpenTimers: () => void;
  onFinishCooking: () => void;
};

function CookMenuButton({ onFinishCooking }: CookMenuButtonProps) {
  return (
    <Button
      label="Done"
      size="sm"
      variant="ghost"
      fullWidth={false}
      onPress={onFinishCooking}
    />
  );
}

export default CookMenuButton;
