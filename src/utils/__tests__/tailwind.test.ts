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
        "text-[28px] leading-[31px]",
      ),
    ).toBe("text-white font-display text-[28px] leading-[31px]");
  });

  it("merges font family overrides cleanly", () => {
    expect(
      cn("text-foreground font-body-bold text-[18px] leading-6", "font-display leading-[22px]"),
    ).toBe("text-foreground text-[18px] font-display leading-[22px]");
  });
});
