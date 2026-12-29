import ContextMenu from "~/components/ContextMenu/ContextMenu";
import type { MenuItemProps } from "~/components/ContextMenu/MenuItem";

export type TimerRowMenuProps = {
  timerLabel: string;
  canSubtractMinute: boolean;
  onSubtractMinute: () => void;
  onRestart: () => void;
  onDelete: () => void;
};

function TimerRowMenu({
  canSubtractMinute,
  onSubtractMinute,
  onRestart,
  onDelete,
}: TimerRowMenuProps) {
  const actions: MenuItemProps[] = [
    ...(canSubtractMinute
      ? [
          {
            label: "Subtract 1 min",
            icon: "Minus" as const,
            onPress: onSubtractMinute,
          },
        ]
      : []),
    {
      label: "Restart",
      icon: "RotateCcw" as const,
      onPress: onRestart,
    },
    {
      label: "Delete timer",
      icon: "Trash2" as const,
      destructive: true,
      onPress: onDelete,
    },
  ];

  return <ContextMenu actions={actions} iconButtonSize="md" />;
}

export default TimerRowMenu;
