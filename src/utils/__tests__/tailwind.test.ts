import { cn } from "../tailwind";

describe("cn", () => {
  it("preserves text color alongside custom ds-* font-size tokens", () => {
    expect(cn("text-foreground", "font-display text-ds-heading")).toBe(
      "text-foreground font-display text-ds-heading",
    );
  });

  it("preserves text-white while allowing explicit font-size override", () => {
    expect(
      cn(
        "text-white",
        "font-display text-ds-heading",
        "text-[29px] leading-[32px]",
      ),
    ).toBe("text-white font-display text-[29px] leading-[32px]");
  });

  it("preserves text colors alongside body/label ds-* font-size tokens", () => {
    expect(cn("text-foreground", "font-body-bold text-ds-headline")).toBe(
      "text-foreground font-body-bold text-ds-headline",
    );
    expect(cn("text-on-primary", "font-body text-ds-body")).toBe(
      "text-on-primary font-body text-ds-body",
    );
    expect(cn("text-muted", "font-body text-ds-caption")).toBe(
      "text-muted font-body text-ds-caption",
    );
    expect(cn("text-white", "font-body text-ds-footnote")).toBe(
      "text-white font-body text-ds-footnote",
    );
  });

  it("overrides ds-* font-size tokens with explicit pixel sizes", () => {
    expect(
      cn(
        "text-foreground",
        "font-body text-ds-caption",
        "font-body-bold",
        "text-[15px] leading-[20px] mb-1.5 ml-0.5",
      ),
    ).toBe(
      "text-foreground font-body-bold text-[15px] leading-[20px] mb-1.5 ml-0.5",
    );
  });

  it("merges font family overrides cleanly", () => {
    expect(
      cn("text-foreground font-body-bold text-[18px] leading-6", "font-display leading-[22px]"),
    ).toBe("text-foreground text-[18px] font-display leading-[22px]");
  });
});
