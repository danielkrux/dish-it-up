# Dish it up: native design migration

**Status:** Proposed. Start with the foundation, shared primitives and Recipes tab. Review that first working screen before migrating the other features.

Use the [interactive mockup](./index.html) with **Sage** selected as the reference for colour, typography, content hierarchy and spacing. Compare it with the [original app screenshots](./screenshots/). The mockup illustrates interactions; it is not a specification for recreating system controls or replacing production data with sample data.

## 1. Keep navigation and system controls native

Keep Expo Router, NativeWind and the existing feature-based architecture. Let the operating system render Liquid Glass, navigation transitions, menus and selection feedback. Brand the content inside those controls rather than drawing custom replacements.

| UI | Implementation |
| --- | --- |
| Bottom tabs and navigation headers | Keep [NativeTabs](../src/app/(app)/(tabs)/_layout.tsx) and a native stack per tab. Keep native titles and back buttons. |
| Header actions and overflow menus | Use `Stack.Toolbar.Button` and `Stack.Toolbar.Menu`, including the [recipe detail menu](../src/features/recipe/components/RecipeDetail/Menu.tsx). |
| In-content menus, dates and destructive confirmations | Native Expo UI menus, native date pickers and native alerts. Keep web fallbacks. |
| Grid/List, Week/Day and Recipe/Note | One controlled `SegmentedPicker` with native platform implementations. |
| Recipe cards, search, chips, cooking instructions and content buttons | Custom React Native content styled with Tailwind. |

## 2. Establish the Sage theme

The first blocker is [app.config.ts](../app.config.ts), which forces light appearance. Change `userInterfaceStyle` to `automatic` and verify in a rebuilt native app. Reconcile [useThemeConfig](../src/hooks/useThemeConfig.ts) and [useSelectedTheme](../src/hooks/useSelectedTheme.ts) at the root so system changes, saved preferences and foregrounding cannot put navigation and content in different modes.

Consolidate the values currently split between [theme.ts](../src/theme.ts), [Tailwind configuration](../tailwind.config.js) and component styles. Define one semantic palette for NativeWind variables and Expo Router. Expose resolved values through `useAppTheme()` for native props such as toolbar tints and loading indicators. Use static class mappings and the existing [cn utility](../src/utils/tailwind.ts) rather than repeating `dark:` overrides throughout features.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `#F6EBD5` | `#211F1D` |
| `surface` | `#EBDDC2` | `#34302D` |
| `foreground` | `#30251C` | `#FFF7E9` |
| `muted` | `#655840` | `#C9BFB4` |
| `border` | `#D6C5A6` | `#49433E` |
| `primary` | `#38704B` | `#AFBF75` |
| `on-primary` | `#FFFFFF` | `#22280F` |
| `accent` | `#326443` | `#C2CE8E` |
| `highlight` | `#FFEAAB` | `#74531F` |
| `highlight-surface` | `#FFF4D5` | `#392F21` |
| `danger` | `#B52420` | `#FF9284` |

Sage uses forest green on warm oat in light mode and olive on warm charcoal in dark mode. Reserve butter yellow for suggestions and ingredient highlights. The mockup's palette selector is a review tool, not a production setting.

```tsx
<View className="flex-1 bg-background px-5">
  <View className="rounded-2xl bg-surface p-4">
    <Text variant="heading">Ingredients</Text>
    <Text variant="caption" tone="secondary">4 servings</Text>
  </View>
</View>
```

### Typography

Load Fraunces and DM Sans in the [root layout](../src/app/_layout.tsx). Use Fraunces for editorial headings and DM Sans for reading and interaction. Keep system typography in native navigation. These are starting sizes, not caps on accessibility scaling.

| Text variant | Font | Size / line height |
| --- | --- | --- |
| `display` | Fraunces Bold | 38 / 42 |
| `title` | Fraunces Bold | 32 / 36 |
| `heading` | Fraunces Bold | 26 / 30 |
| `subheading` | Fraunces Bold | 22 / 26 |
| `headline` | DM Sans Bold | 18 / 24 |
| `body` | DM Sans Regular | 16 / 24 |
| `caption` | DM Sans Regular | 14 / 20 |
| `footnote` | DM Sans Regular | 12 / 16 |

## 3. Align component APIs with Proost

Use Proost's `client/src/components/` and `client/src/lib/theme.ts` as references for naming and composition. Keep Dish it up's own fonts, colours and Tailwind implementation. Do not introduce a cross-project package or runtime dependency on the Proost checkout. Reconsider sharing code only once both apps' APIs have settled.

| Primitive | Proposed contract |
| --- | --- |
| [Text](../src/components/Text.tsx) | Add `variant`, `tone` and `weight`. Support existing `type` and `size` during migration, including animated text. |
| [Button](../src/components/Button.tsx) | Use `label`, `sm` / `md` sizes and `primary`, `secondary`, `ghost`, `subtle`, `destructive` variants. Preserve icons, loading, disabled state and `className`. Keep legacy calls working until migrated. |
| `Pressable`, `IconButton`, `Screen` | Standardize content press feedback, accessible names, touch targets and screen insets. Do not replace native toolbar buttons. |
| `Sheet`, `FormSheet` | Named presentations with shared titles, dismissal, scrolling, keyboard handling and optional Cancel/Save controls. |
| `List`, `ListSection`, `ListGroup`, `ListItem` | Compose settings and short grouped lists. Retain virtualized lists for large recipe collections. |
| `FieldGroup`, `TextField`, `SelectField`, `DateField`, `RatingField` | Consistent labels, validation and platform controls. |
| `SearchBar`, `Chip`, `SegmentedPicker` | Shared controlled inputs. Feature state belongs to the caller. |

Keep generic UI in `src/components/` with `list/` and `form/` subdirectories. Keep recipe cards, filter rules, ingredient logic and meal planning inside `src/features/`. If the theme outgrows a single module, split it into `src/theme/{colors,typography,index}.ts` while preserving the `~/theme` import path.

```tsx
<Text variant="headline">Citroen-ricotta linguine</Text>
<Text variant="caption" tone="secondary">20 minutes</Text>
<Button label="Start cooking" icon="Play" onPress={handleStartCooking} />
<Button label="Add to groceries" variant="secondary" onPress={handleAddToGroceries} />
```

### Sheets and routes

Adopt the API of Proost's `Sheet` and `FormSheet`, not necessarily its library. Before replacing [BottomSheetModal](../src/components/BottomSheetModal.tsx), prototype the same category form with Expo UI and Proost's TrueSheet approach. Check autofocus, keyboard dismissal, scrolling, nested presentation, dark appearance and platform support. Prefer Expo UI if it meets those needs. Keep library-specific refs and dismissal logic out of features.

| Interaction | Presentation |
| --- | --- |
| Create/rename category, log recipe, meal note | `FormSheet` |
| Filters, website import | `Sheet` |
| Planner recipe selection | Large sheet or native modal, retaining multi-select |
| Create/edit recipe, cook mode | Native full-screen routes |
| Select groceries | Native route |
| Confirm deletion | Native alert |

```tsx
<FormSheet
  name="create-category"
  title="New category"
  submitLabel="Create"
  onSubmit={handleSubmit}
  submitDisabled={!isValid}
>
  <CategoryForm />
</FormSheet>
```

### Segmented controls

Use the installed `@expo/ui/community/segmented-control` for text choices. Its wrapper takes string labels. For the icon-only Grid/List control, use a SwiftUI segmented `Picker` on iOS and native segmented buttons on Android, with accessible labels and a Tailwind web fallback. Keep platform details inside the wrapper.

```tsx
<SegmentedPicker
  value={view}
  options={[
    { value: "week", label: "Week" },
    { value: "day", label: "Day" },
  ]}
  onChange={setView}
/>
```

## 4. Share recipe discovery without sharing screen state

[SearchAndFilter](../src/features/home/components/SearchAndFilter.tsx) reads and writes route parameters. The planner's [RecipeSelectList](../src/features/meal-planner/components/RecipeSelectList.tsx) reuses it but runs a separate query with fixed sorting. Separate presentation, filtering and selection so both flows behave consistently.

- `useRecipeFilters`: define query, category, quick meals, favourites, sorting and reset behaviour. Keep URL-backed state for Recipes and independent state for the planner.
- `useFilteredRecipes`: reuse query keys, fetching and filtering rules. Verify ingredient search and sort support against the API before promising parity. Do not filter only a partial result set.
- `RecipeSearchAndFilter`: controlled search and chips with native sort/filter actions.
- `RecipeCard`: grid and list variants with consistent leading alignment. Keep Tonight's Pick outside the layout switch and avoid duplicating the featured recipe in results.
- `RecipePicker`: retain multi-selection and save behaviour. Changing planner filters must not alter the Recipes tab or discard selected recipes.

Preserve [RecipeList](../src/features/home/components/RecipeList.tsx) tablet navigation, share-extension imports, existing mutations and the [cook-mode matching logic](../src/features/cook-mode/utils.ts). Treat the mockup's sample recipes and schedules as examples, not production logic.

## 5. Rollout checklist

Each phase should be independently reviewable. Build primitives as their first screen needs them rather than blocking Recipes on a complete component library.

- [ ] **1 — Foundation:** Enable system appearance, load fonts and connect Sage tokens to NativeWind and Expo Router.
- [ ] **2 — Primitives:** Introduce compatible text and button APIs, press feedback, the sheet prototype and native segmented control.
- [ ] **3 — Recipes:** Migrate search, chips, native sorting, Tonight's Pick, grid/list views, loading and empty states. Preserve native add and header actions.

**Review checkpoint:** Compare the working Recipes tab with the mockup on a device in both themes. Approve typography, colour, spacing, scroll behaviour and native navigation before expanding the migration.

- [ ] **4 — Recipe details:** Add hero image, metadata, plain ingredients, numbered instructions and a cooking action that never covers content. Keep Edit, Visit website when available, Add to groceries, Log recipe, Add to meal plan and Delete in the native menu. Reuse today plus six days for the Plan shortcut.
- [ ] **5 — Cook mode:** Preserve ingredient matching and checklists. Update step progress, highlighted text and controls. Remove the decorative chef hat.
- [ ] **6 — Meal planner:** Connect Week/Day views to the same data. Add shared recipe discovery, notes and meal management. Verify week boundaries and multiple meals per day.
- [ ] **7 — Groceries:** Migrate progress, collection rows, serving adjustments and ingredient selection. Remove the decorative header basket.
- [ ] **8 — Add and edit:** Align website import, review, manual creation and editing. Create categories in a sheet without losing the draft.
- [ ] **9 — Profile:** Migrate favourites, history, settings, category management, sign-out and confirmed account deletion. Keep existing production safeguards.
- [ ] **10 — Cleanup:** Remove obsolete props, styles, wrappers and dependencies only after checking remaining callers and platform fallbacks.

## 6. Verification for each phase

- Capture light and dark screenshots with Argent and compare against the mockup and original app. Prefer native platform behaviour over matching simulated glass pixel for pixel.
- Check small and large iPhones, Android, tablet layouts and web fallbacks. Verify header and tab insets, gestures, scrolling and keyboard presentation.
- Test long Dutch recipe names, large text, contrast, screen-reader labels, empty/loading/error states and recipes without photos.
- Exercise the affected flows with real app data, including cancellation, navigation back, repeated sheet openings and theme changes while the app is open.
- Run the project's relevant type checks, lint and tests, including existing cook-mode matching tests when modifying cooking UI. Record remaining platform gaps before moving on.
