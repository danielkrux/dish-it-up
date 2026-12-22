import { useState } from "react";

import Button from "~/components/Button";
import InputBase from "~/components/Inputs/TextInputBase";
import Sheet from "~/components/Sheet";
import useCreateCategory from "../hooks/useCreateCategory";
import useUpdateCategory from "../hooks/useUpdateCategory";
import type { CategoryWithCount } from "../recipe.types";

export type CategoryFormSheetProps = {
  open: boolean;
  onDismiss: () => void;
  initialCategory?: { id: string; name: string } | null;
  existingNames?: string[];
  onCreated?: (category: CategoryWithCount) => void;
  onUpdated?: () => void;
};

export function CategoryFormSheet({
  open,
  onDismiss,
  initialCategory = null,
  existingNames = [],
  onCreated,
  onUpdated,
}: CategoryFormSheetProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [prevSessionKey, setPrevSessionKey] = useState<string | null>(null);

  const sessionKey = open
    ? `${initialCategory?.id ?? "new"}|${initialCategory?.name ?? ""}`
    : null;

  if (sessionKey !== prevSessionKey) {
    setPrevSessionKey(sessionKey);
    if (open) {
      setName(initialCategory?.name ?? "");
      setError(undefined);
    }
  }

  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const isSubmitting = createMutation.isLoading || updateMutation.isLoading;
  const isEditing = Boolean(initialCategory);

  function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a category name.");
      return;
    }

    const lower = trimmed.toLowerCase();
    const initialLower = initialCategory?.name.trim().toLowerCase();
    const duplicate = existingNames.some((existing) => {
      const existingLower = existing.trim().toLowerCase();
      return existingLower === lower && existingLower !== initialLower;
    });

    if (duplicate) {
      setError("That category already exists.");
      return;
    }

    setError(undefined);

    if (initialCategory) {
      updateMutation.mutate(
        { id: initialCategory.id, name: trimmed },
        {
          onSuccess: () => {
            onUpdated?.();
            onDismiss();
          },
          onError: () => {
            setError("Could not rename category. Please try again.");
          },
        },
      );
      return;
    }

    createMutation.mutate(trimmed, {
      onSuccess: (created) => {
        onCreated?.(created);
        onDismiss();
      },
      onError: () => {
        setError("Could not create category. Please try again.");
      },
    });
  }

  return (
    <Sheet
      name="category-form"
      open={open}
      onDismiss={onDismiss}
      title={isEditing ? "Rename category" : "New category"}
      // submitLabel={isEditing ? "Save" : "Create"}
      // submitting={isSubmitting}
      // submitDisabled={!name.trim() || isSubmitting}
      // onSubmit={handleSubmit}
    >
      <InputBase
        label="Category name"
        placeholder="e.g. Weeknight, Pasta…"
        value={name}
        onChangeText={(value) => {
          setName(value);
          if (error) setError(undefined);
        }}
        error={error}
        maxLength={60}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
        containerClassName="mb-8"
      />
      <Button
        label={isEditing ? "Save" : "Create"}
        onPress={handleSubmit}
        disabled={!name.trim() || isSubmitting}
        className="mb-2"
      />
      <Button label="Cancel" onPress={onDismiss} variant="ghost" />
    </Sheet>
  );
}

export default CategoryFormSheet;
