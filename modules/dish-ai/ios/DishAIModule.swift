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
struct StepIngredientMatchAI {
  @Guide(description: "0-based indices of ingredients from the numbered ingredient list that are used or referenced in this cooking step.")
  var ingredientIndices: [Int]

  @Guide(description: "Exact verbatim words or short phrases from the instruction text that refer to those ingredients, suitable for inline highlighting.")
  var phrases: [String]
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

    AsyncFunction("matchCookStepIngredients") {
      (instruction: String, ingredients: [String], promise: Promise) in
      self.matchCookStepIngredients(
        instruction: instruction,
        ingredients: ingredients,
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

  private func matchCookStepIngredients(
    instruction: String,
    ingredients: [String],
    promise: Promise
  ) {
    guard !instruction.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, !ingredients.isEmpty else {
      let empty: [String: Any] = [
        "ingredientIndices": [Int](),
        "phrases": [String](),
      ]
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
    You match ingredients from a numbered list to a single cooking instruction step.
    Rules:
    - Return the 0-based indices of all ingredients referenced or used in the instruction step, including shorthand names, synonyms, singular/plural forms, and Dutch/English inflections (e.g. 'oil' for 'Extra virgin olive oil', 'onion' for 'Red onion, finely chopped', 'uien' for 'ui').
    - Return exact verbatim words or short phrases from the instruction text that refer to those ingredients so the app can highlight them inline.
    - Do not include cooking verbs, equipment, or unrelated words in phrases.
    - If the step does not mention any listed ingredients (e.g. preheating an oven), return empty arrays.
    """

    var promptLines = ["Instruction step:", instruction, "", "Ingredients:"]
    for (index, ingredient) in ingredients.enumerated() {
      promptLines.append("\(index). \(ingredient)")
    }
    let prompt = promptLines.joined(separator: "\n")

    Task {
      do {
        let session = LanguageModelSession(instructions: instructions)
        let response = try await session.respond(
          to: prompt,
          generating: StepIngredientMatchAI.self
        )
        let content = response.content
        let payload: [String: Any] = [
          "ingredientIndices": content.ingredientIndices,
          "phrases": content.phrases,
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
}
