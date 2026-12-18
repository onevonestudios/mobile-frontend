import { describe, expect, it } from "bun:test";
import { sanitizeOtpDigits } from "./otpInput";

describe("sanitizeOtpDigits", () => {
  it("strips non-digits and caps at six", () => {
    expect(sanitizeOtpDigits("12ab34-56")).toBe("123456");
    expect(sanitizeOtpDigits("9999999")).toBe("999999");
  });

  it("returns empty for no digits", () => {
    expect(sanitizeOtpDigits("abc")).toBe("");
  });
});
