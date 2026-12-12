const failures = {
  INVALID_URL: [400, "Please enter a public HTTP or HTTPS recipe URL."],
  SOURCE_DENIED: [
    502,
    "The recipe website denied access to the importer. You can add the recipe manually.",
  ],
  FETCH_FAILED: [502, "Could not load the recipe website."],
  FETCH_TIMEOUT: [504, "The recipe website took too long to respond."],
  TOO_LARGE: [413, "The recipe page is too large to import."],
  UNSUPPORTED_FORMAT: [415, "This recipe format is not supported."],
  RECIPE_NOT_FOUND: [422, "No recipe was found on this page."],
  INVALID_RECIPE: [
    422,
    "The recipe data is malformed or missing a name or ingredients.",
  ],
  INTERNAL_ERROR: [500, "Could not import the recipe. Please try again."],
} as const;

export class ImportError extends Error {
  constructor(readonly code: keyof typeof failures) {
    super(failures[code][1]);
  }

  get status() {
    return failures[this.code][0];
  }
}
