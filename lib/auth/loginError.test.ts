import { describe, expect, it } from "bun:test";
import { isEmailVerificationRequiredError, loginFailureCopy } from "./loginError";

describe("isEmailVerificationRequiredError", () => {
  it("matches the backend verify-before-login message", () => {
    expect(isEmailVerificationRequiredError("Please verify your email before logging in")).toBe(true);
  });

  it("does not treat invalid credentials as a verify redirect", () => {
    expect(isEmailVerificationRequiredError("Invalid credentials")).toBe(false);
  });
});

describe("loginFailureCopy", () => {
  it("uses the API message as the toast description", () => {
    expect(loginFailureCopy("Invalid credentials")).toEqual({
      title: "Sign In Failed",
      description: "Invalid credentials",
    });
  });

  it("falls back when the message is empty", () => {
    expect(loginFailureCopy("   ")).toEqual({
      title: "Sign In Failed",
      description: "Please check your credentials.",
    });
  });
});
