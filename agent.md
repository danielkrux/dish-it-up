# Implementing HTML mockups in Dish it up

**Use the mockup for intent and the app for implementation.** Preserve hierarchy, content, interactions and states. When HTML styling conflicts with the app’s design system, use the app’s conventions and note the difference.

## Before editing

1. Identify the requested flow and chosen variant. Separate review controls, sample data, simulated device chrome and alternative designs from the product UI. Ask if an unresolved choice changes behavior or scope.
2. Trace the current screen, state owner and actions. Find a comparable app screen and inspect the feature’s existing components, [shared components](./src/components/) and platform-specific implementations.
3. Map each visible element to a component and variant **before** writing JSX. Read its props and at least one real call site. Search by behavior as well as appearance: a pill might be a selectable option, a filter or a button.

## Reuse rules

| Mockup element | App implementation |
| --- | --- |
| Headings, labels, values, hints | Use [Text](./src/components/Text.tsx) with `variant`, `tone` and, where needed, `weight` from [typography](./src/theme/typography.ts). Pick by role, e.g. `heading`, `headline`, `body`, `caption`. Do not copy CSS sizes, use raw React Native Text, or add `fontSize`, `lineHeight`, `text-[15px]` or custom font families to approximate a screenshot. |
| Selectable suggestions | Use [Chip](./src/components/Chip.tsx) with `label`, `value`, `isSelected` and `onPress`. Derive selection from the actual value. Do not build a lookalike from a rounded pressable and text. |
| Actions and symbols | Use [Button](./src/components/Button.tsx), [IconButton](./src/components/IconButton.tsx) and [Icon](./src/components/Icon.tsx). Keep their built-in sizing, press feedback, disabled states and accessibility behavior. |
| Sheets, navigation and menus | Follow existing [Sheet](./src/components/Sheet.tsx), [FormSheet](./src/components/FormSheet.tsx), [Header](./src/components/Header.tsx) and [ContextMenu](./src/components/ContextMenu/) patterns. Reuse dismissal, back, inset and scrolling behavior. |
| Fields, choices, rows and feedback | Check [Inputs](./src/components/Inputs/), [SegmentedPicker](./src/components/SegmentedPicker/), [list](./src/components/list/) and [Toast](./src/components/Toast.tsx) before building controls. |

These examples apply to **all** UI. Prefer existing props, then composition. Use layout wrappers for positioning, not to reskin controls. Follow [theme](./src/theme/) and [NativeWind configuration](./tailwind.config.js) for semantic colors, spacing and radii. Use `useAppTheme` when a native API needs a resolved color. Never paste the mockup’s palette or arbitrary CSS measurements into the app.

If no suitable primitive or variant exists, explain what is missing, the closest existing option and the smallest proposed extension. Get approval before introducing a new design-system component, token, variant or dependency. Keep feature-specific behavior in the feature, not in a duplicate control.

## Verify before handoff

- Keep app hooks, navigation, persistence, localization, permissions and error handling. Do not port browser timers, mock state or demo-only switches.
- Exercise the real flow, including cancel/back, disabled and failure states. Check small screens, long translations, larger text, keyboard, safe areas, both themes, accessible labels/states and reduced motion where relevant.
- Compare with the selected mockup by hierarchy and behavior, not pixel equality. Run relevant checks, inspect the diff for one-off styling or duplicated controls, and report what was verified, untested or intentionally different.

Example: [Cook mode timer sheet handoff](./design-review/cook-mode-timers-handoff.md).
