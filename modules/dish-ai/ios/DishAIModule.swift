import ExpoModulesCore
import Foundation

#if canImport(FoundationModels)
import FoundationModels

@available(iOS 26.0, *)
@Generable
struct ParsedIngredientAI {
  @Guide(description: "Clean ingredient name without leading quantity or unit. NEVER translate into English or any other language; copy the ingredient name verbatim in the exact original language of the input (e.g. keep Dutch words like 'eieren', 'slagroom', 'melkchocolade (in kleine stukjes)', 'zout'). Keep cooking preparation notes and parenthetical details verbatim.")
  var name: String

  @Guide(description: "Exact numeric quantity as written in the input line (do NOT convert or multiply units; for ranges use the lower number). Omit if no quantity is explicitly stated in the input.")
  var amount: Double?

  @Guide(description: "Exact short unit as written in the input line in the original language (e.g. 'g', 'kg', 'ml', 'cl', 'dl', 'l', 'oz', 'fl oz', 'lb', 'cup', 'tbsp', 'tsp', 'el', 'tl', 'clove', 'teen', 'can', 'blik', 'pinch', 'snuf', 'snufje', 'zakje'). Omit if no unit is written or if it is a countable whole item like eggs/eieren or onions/uien. Do NOT output words like 'nil', 'null', or 'none'.")
  var unit: String?
}

@available(iOS 26.0, *)
@Generable
struct ParsedIngredientListAI {
  @Guide(description: "Parsed ingredients in the exact same order as the input lines, one entry per input line.")
  var ingredients: [ParsedIngredientAI]
}

@available(iOS 26.0, *)
@Generable
struct RecipeMetaAI {
  @Guide(description: "Up to 3 category names chosen verbatim from the provided existing categories list. Return an empty array if none fit. Never invent new category names.")
  var categories: [String]

  @Guide(description: "Normalized serving count as a short numeric string (e.g. '4' for 'Serves 4-6' or '4 personen'). Omit if unknown.")
  var recipeYield: String?

  @Guide(description: "Clean concise human-readable total time (e.g. '45 min', '1 hr 30 min'). Omit if unknown.")
  var totalTime: String?
}

@available(iOS 26.0, *)
@Generable
struct ExtractedStepTimerAI {
  @Guide(description: "0-based step index matching the numbered instruction list (step '1.' has stepIndex 0).")
  var stepIndex: Int

  @Guide(description: "Exact verbatim duration phrase from that step in its original language (e.g. '8–10 minuten', '5 minutes', 'een kwartier', 'half an hour'). Never translate or paraphrase.")
  var matchText: String

  @Guide(description: "Concise 2-4 word cooking action label for this timer in the recipe's own language (e.g. 'Kook de linguine', 'Bak prei & erwten', 'Simmer the sauce').")
  var label: String

  @Guide(description: "Minimum duration in positive whole seconds (e.g. '8–10 minuten' -> 480, 'een kwartier' -> 900). Use the same value as maxSeconds when not a range.")
  var minSeconds: Int

  @Guide(description: "Maximum duration in positive whole seconds (e.g. '8–10 minuten' -> 600). Must be >= minSeconds.")
  var maxSeconds: Int
}

@available(iOS 26.0, *)
@Generable
struct ExtractedStepTimerListAI {
  @Guide(description: "Actionable cooking, baking, simmering, resting, or chilling timers extracted from the recipe steps. Empty array if no timers are mentioned.")
  var timers: [ExtractedStepTimerAI]
}
#endif

public final class DishAIModule: Module {
  public func definition() -> ModuleDefinition {
    Name("DishAI")

    Function("getAvailability") { () -> String in
      self.getAvailability()
    }

    AsyncFunction("parseIngredients") { (lines: [String], promise: Promise) in
      self.parseIngredients(lines: lines, promise: promise)
    }

    AsyncFunction("enrichRecipeMeta") {
      (
        name: String,
        description: String?,
        ingredients: [String],
        rawYield: String?,
        rawTime: String?,
        categories: [String],
        promise: Promise
      ) in
      self.enrichRecipeMeta(
        name: name,
        description: description,
        ingredients: ingredients,
        rawYield: rawYield,
        rawTime: rawTime,
        categories: categories,
        promise: promise
      )
    }

    AsyncFunction("mapRecipeIngredientAliases") {
      (ingredients: [String], instructions: [String], promise: Promise) in
      self.mapRecipeIngredientAliases(
        ingredients: ingredients,
        instructions: instructions,
        promise: promise
      )
    }

    AsyncFunction("extractCookStepTimers") {
      (instructions: [String], promise: Promise) in
      self.extractCookStepTimers(
        instructions: instructions,
        promise: promise
      )
    }
  }

  private static let nullLikeValues: Set<String> = [
    "nil",
    "null",
    "none",
    "n/a",
    "na",
    "undefined",
    "unknown",
    "-",
  ]

  private func sanitizeOptionalString(_ value: String?) -> String? {
    guard let trimmed = value?.trimmingCharacters(in: .whitespacesAndNewlines),
          !trimmed.isEmpty,
          !Self.nullLikeValues.contains(trimmed.lowercased()) else {
      return nil
    }
    return trimmed
  }

  private func getAvailability() -> String {
    #if canImport(FoundationModels)
    if #available(iOS 26.0, *) {
      switch SystemLanguageModel.default.availability {
      case .available:
        return "available"
      case .unavailable(.deviceNotEligible):
        return "deviceNotEligible"
      case .unavailable(.appleIntelligenceNotEnabled):
        return "appleIntelligenceNotEnabled"
      case .unavailable(.modelNotReady):
        return "modelNotReady"
      @unknown default:
        return "unavailable"
      }
    }
    return "unsupportedOS"
    #else
    return "unavailable"
    #endif
  }

  private func parseIngredients(lines: [String], promise: Promise) {
    guard !lines.isEmpty else {
      let empty: [[String: Any]] = []
      promise.resolve(empty)
      return
    }

    #if canImport(FoundationModels)
    guard #available(iOS 26.0, *) else {
      promise.reject("UNSUPPORTED_OS", "Requires iOS 26 or newer.")
      return
    }

    guard case .available = SystemLanguageModel.default.availability else {
      promise.reject("UNAVAILABLE", "Apple Intelligence is not available on this device.")
      return
    }

    let instructions = """
    You parse cooking recipe ingredient lines into structured data for a cooking app.
    Rules:
    - Return one entry per input line, in the exact same order.
    - NEVER translate into English or any other language; copy the ingredient name and unit verbatim in the exact original language of the input.
    - Extract amount and unit exactly as written in the input. NEVER multiply or convert units — the app converts to metric automatically.
    - For numeric ranges (e.g. '2-3 cloves', '2-3 tenen'), use the lower number.
    - If there is no explicit quantity in the input line (e.g. 'snuf zout', 'salt to taste'), omit BOTH amount and unit. Do NOT invent an amount of 1 and do NOT output literal strings like 'nil', 'null', or 'none'.
    - Keep cooking preparation notes in the ingredient name (e.g. 'red onion, finely chopped', 'garlic (minced)', 'ui, gesnipperd', 'melkchocolade (in kleine stukjes)').
    - Keep size adjectives in the ingredient name rather than as units (e.g. '2 large eggs' -> amount: 2, omit unit, name: 'large eggs'; '2 grote uien' -> amount: 2, omit unit, name: 'grote uien').
    - Example (Dutch): '1 zakje Klop-Fix' -> amount: 1, unit: 'zakje', name: 'Klop-Fix'.
    - Example (Dutch): 'snuf zout' -> omit amount, omit unit, name: 'snuf zout'.
    - Example (English): '2 cloves garlic' -> amount: 2, unit: 'cloves', name: 'garlic'.
    """

    var promptLines = ["Parse these recipe ingredient lines:"]
    for (index, line) in lines.enumerated() {
      promptLines.append("\(index + 1). \(line)")
    }
    let prompt = promptLines.joined(separator: "\n")

    Task {
      do {
        let session = LanguageModelSession(instructions: instructions)
        let response = try await session.respond(
          to: prompt,
          generating: ParsedIngredientListAI.self
        )
        let mapped: [[String: Any]] = response.content.ingredients.map { item in
          let sanitizedUnit = self.sanitizeOptionalString(item.unit)
          let entry: [String: Any] = [
            "name": item.name,
            "amount": item.amount ?? NSNull(),
            "unit": sanitizedUnit ?? NSNull(),
          ]
          return entry
        }
        promise.resolve(mapped)
      } catch {
        promise.reject("GENERATION_FAILED", error.localizedDescription)
      }
    }
    #else
    promise.reject("UNAVAILABLE", "FoundationModels is unavailable in this build.")
    #endif
  }

  private func enrichRecipeMeta(
    name: String,
    description: String?,
    ingredients: [String],
    rawYield: String?,
    rawTime: String?,
    categories: [String],
    promise: Promise
  ) {
    #if canImport(FoundationModels)
    guard #available(iOS 26.0, *) else {
      promise.reject("UNSUPPORTED_OS", "Requires iOS 26 or newer.")
      return
    }

    guard case .available = SystemLanguageModel.default.availability else {
      promise.reject("UNAVAILABLE", "Apple Intelligence is not available on this device.")
      return
    }

    let instructions = """
    You normalize imported cooking recipe metadata and suggest matching categories from the user's existing category list.
    Rules:
    - Only pick category names verbatim from the provided existing categories list (maximum 3). Never invent new category names. Return an empty array if none fit or the list is empty.
    - For recipeYield, return only the short numeric serving count (e.g. '4' for 'Serves 4-6' or '4 personen'). If raw yield is missing, infer it from the description or instructions excerpt if mentioned (e.g. 'Verdeel in 4 bollen' -> '4'), otherwise return nil.
    - For totalTime, return a concise readable duration (e.g. '45 min' or '1 hr 30 min'), or nil if unknown.
    """

    var promptLines = ["Recipe title: \(name)"]
    if let description = description, !description.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
      promptLines.append("Description: \(description)")
    }
    if let rawYield = rawYield, !rawYield.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
      promptLines.append("Raw yield: \(rawYield)")
    }
    if let rawTime = rawTime, !rawTime.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
      promptLines.append("Raw total time: \(rawTime)")
    }
    if !ingredients.isEmpty {
      promptLines.append("Ingredients: \(ingredients.prefix(25).joined(separator: "; "))")
    }
    if !categories.isEmpty {
      promptLines.append("Existing categories: \(categories.joined(separator: ", "))")
    } else {
      promptLines.append("Existing categories: (none)")
    }
    let prompt = promptLines.joined(separator: "\n")

    Task {
      do {
        let session = LanguageModelSession(instructions: instructions)
        let response = try await session.respond(
          to: prompt,
          generating: RecipeMetaAI.self
        )
        let content = response.content
        let payload: [String: Any] = [
          "categories": content.categories,
          "recipeYield": self.sanitizeOptionalString(content.recipeYield) ?? NSNull(),
          "totalTime": self.sanitizeOptionalString(content.totalTime) ?? NSNull(),
        ]
        promise.resolve(payload)
      } catch {
        promise.reject("GENERATION_FAILED", error.localizedDescription)
      }
    }
    #else
    promise.reject("UNAVAILABLE", "FoundationModels is unavailable in this build.")
    #endif
  }

  private func sanitizeAlias(_ value: String) -> String? {
    let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty, trimmed.count <= 40 else {
      return nil
    }
    let wordCount = trimmed.split(whereSeparator: { $0.isWhitespace }).count
    guard wordCount >= 1, wordCount <= 3 else {
      return nil
    }
    return trimmed
  }

  private func mapRecipeIngredientAliases(
    ingredients: [String],
    instructions: [String],
    promise: Promise
  ) {
    let trimmedInstructions = instructions
      .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
      .filter { !$0.isEmpty }

    var seenIngredients = Set<String>()
    var uniqueIngredients: [String] = []
    for raw in ingredients {
      let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
      if !trimmed.isEmpty && !seenIngredients.contains(trimmed) {
        seenIngredients.insert(trimmed)
        uniqueIngredients.append(trimmed)
      }
    }

    guard !uniqueIngredients.isEmpty, !trimmedInstructions.isEmpty else {
      let empty: [[String: Any]] = []
      promise.resolve(empty)
      return
    }

    #if canImport(FoundationModels)
    guard #available(iOS 26.0, *) else {
      promise.reject("UNSUPPORTED_OS", "Requires iOS 26 or newer.")
      return
    }

    guard case .available = SystemLanguageModel.default.availability else {
      promise.reject("UNAVAILABLE", "Apple Intelligence is not available on this device.")
      return
    }

    let systemInstructions = """
    You map each recipe ingredient to the exact verbatim words or short 1-2 word noun phrases in the recipe instructions that directly name that ingredient.
    Rules:
    - Return one entry for EVERY ingredient in the list.
    - Copy every alias verbatim from the instructions text, strictly in the recipe's own language.
    - Include ALL distinct ways the instructions name an ingredient across all steps:
      1. Exact, singular, or plural forms
      2. Short base names of qualified/compound ingredients (e.g. a compound oil -> the oil word, a cut -> the meat word)
      3. Full compound words in the instructions that contain the ingredient name (e.g. orange-mixture / orange-wedges as one word)
      4. Generic food category words that refer to that ingredient (e.g. meat/vlees, fish/vis, pasta, cheese/kaas, rice/rijst)
    - An ingredient can have multiple aliases (e.g. both its specific name and meat/vlees, or both its base name and a compound word).
    - NEVER include articles (the, a, de, het, een), cooking verbs, kitchen tools (oven, pan, dish, foil), generic parts (peel/schil, zest/rasp, juice/sap, wedges/partjes, fruit/vrucht, slices/plakken), or vague group words (vegetables/groenten, mixture/mengsel, sauce/saus unless the ingredient itself is a sauce).
    """

    let instructionsBlock = trimmedInstructions.enumerated()
      .map { "\($0.offset + 1). \($0.element)" }
      .joined(separator: "\n")

    let batchSize = 15
    let batches: [[String]] = stride(from: 0, to: uniqueIngredients.count, by: batchSize).map {
      Array(uniqueIngredients[$0..<min($0 + batchSize, uniqueIngredients.count)])
    }

    Task {
      do {
        var results: [[String: Any]] = []
        let options = GenerationOptions(samplingMode: .greedy)

        for batch in batches {
          let ingredientChoice = DynamicGenerationSchema(
            name: "IngredientName",
            description: "Exact ingredient name from the input list.",
            anyOf: batch
          )
          let entrySchema = DynamicGenerationSchema(
            name: "IngredientMapping",
            properties: [
              DynamicGenerationSchema.Property(
                name: "ingredient",
                description: "Exact ingredient name from the list.",
                schema: DynamicGenerationSchema(referenceTo: "IngredientName")
              ),
              DynamicGenerationSchema.Property(
                name: "aliases",
                description: "Distinct exact verbatim words or short 1-2 word noun phrases from the recipe instructions that directly name this ingredient (exact forms, plurals, short base names, compound words containing the ingredient name, or generic food categories like meat/vlees, fish/vis, pasta, cheese/kaas, rice/rijst). Stay strictly in the recipe's language.",
                schema: DynamicGenerationSchema(arrayOf: DynamicGenerationSchema(type: String.self))
              ),
            ]
          )
          let rootSchema = DynamicGenerationSchema(
            name: "RecipeIngredientMap",
            properties: [
              DynamicGenerationSchema.Property(
                name: "items",
                description: "One entry per ingredient from the input list, in order.",
                schema: DynamicGenerationSchema(
                  arrayOf: entrySchema,
                  minimumElements: batch.count,
                  maximumElements: batch.count
                )
              )
            ]
          )
          let schema = try GenerationSchema(
            root: rootSchema,
            dependencies: [ingredientChoice]
          )

          let prompt = """
          Ingredients:
          \(batch.map { "- \($0)" }.joined(separator: "\n"))

          Instructions:
          \(instructionsBlock)
          """

          let session = LanguageModelSession(instructions: systemInstructions)
          let response = try await session.respond(
            to: prompt,
            schema: schema,
            includeSchemaInPrompt: true,
            options: options
          )

          if case .structure(let props, _) = response.content.kind,
             let itemsVal = props["items"],
             case .array(let items) = itemsVal.kind {
            for item in items {
              guard let ingredient = try? item.value(String.self, forProperty: "ingredient"),
                    !ingredient.isEmpty else {
                continue
              }
              let rawAliases = (try? item.value([String].self, forProperty: "aliases")) ?? []
              let cleanedAliases = rawAliases.compactMap { self.sanitizeAlias($0) }
              results.append([
                "ingredient": ingredient,
                "aliases": cleanedAliases,
              ])
            }
          }
        }

        promise.resolve(results)
      } catch {
        promise.reject("GENERATION_FAILED", error.localizedDescription)
      }
    }
    #else
    promise.reject("UNAVAILABLE", "FoundationModels is unavailable in this build.")
    #endif
  }

  private func extractCookStepTimers(
    instructions: [String],
    promise: Promise
  ) {
    let trimmedInstructions = instructions.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
    guard trimmedInstructions.contains(where: { !$0.isEmpty }) else {
      let empty: [[String: Any]] = []
      promise.resolve(empty)
      return
    }

    #if canImport(FoundationModels)
    guard #available(iOS 26.0, *) else {
      promise.reject("UNSUPPORTED_OS", "Requires iOS 26 or newer.")
      return
    }

    guard case .available = SystemLanguageModel.default.availability else {
      promise.reject("UNAVAILABLE", "Apple Intelligence is not available on this device.")
      return
    }

    let systemInstructions = """
    You extract actionable cooking timers from indexed recipe instructions.
    Rules:
    - Each instruction starts with its exact 0-based index in brackets, like '[0] ...'. Always copy that exact number as stepIndex.
    - Only extract real cooking, baking, boiling, frying, simmering, resting, marinating, or chilling durations that a cook would set a timer for.
    - Ignore temperatures (200°C, 350°F), servings (4 personen), weights, volumes, or vague phrases without a measurable duration (e.g. 'until golden', 'briefly').
    - Copy matchText STRICTLY VERBATIM from that instruction in its original language (including ranges like '8–10 minuten' or '5-7 minutes', and natural phrases like 'een kwartier' or 'half an hour').
    - Keep label concise (2-4 words) in the recipe's own language describing what is being timed (e.g. 'Kook de linguine', 'Bak prei & erwten', 'Simmer the sauce').
    - Convert durations to positive integer seconds for minSeconds and maxSeconds (equal when not a range).
    """

    let prompt = trimmedInstructions.enumerated()
      .map { "[\($0.offset)] \($0.element)" }
      .joined(separator: "\n")

    Task {
      do {
        let options = GenerationOptions(samplingMode: .greedy)
        let session = LanguageModelSession(instructions: systemInstructions)
        let response = try await session.respond(
          to: "Extract all cooking timers from these steps:\n\(prompt)",
          generating: ExtractedStepTimerListAI.self,
          options: options
        )
        let mapped: [[String: Any]] = response.content.timers.compactMap { item in
          let matchText = item.matchText.trimmingCharacters(in: .whitespacesAndNewlines)
          let label = item.label.trimmingCharacters(in: .whitespacesAndNewlines)
          guard !matchText.isEmpty,
                item.stepIndex >= 0,
                item.stepIndex < trimmedInstructions.count,
                item.minSeconds > 0 else {
            return nil
          }
          let maxSeconds = max(item.minSeconds, item.maxSeconds)
          return [
            "stepIndex": item.stepIndex,
            "matchText": matchText,
            "label": label.isEmpty ? "Step \(item.stepIndex + 1)" : label,
            "minSeconds": item.minSeconds,
            "maxSeconds": maxSeconds,
          ]
        }
        promise.resolve(mapped)
      } catch {
        promise.reject("GENERATION_FAILED", error.localizedDescription)
      }
    }
    #else
    promise.reject("UNAVAILABLE", "FoundationModels is unavailable in this build.")
    #endif
  }
}
