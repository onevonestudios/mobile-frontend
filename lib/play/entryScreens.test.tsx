import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup as render } from "react-dom/server";
import { AuthCard, AuthSubmit, EmailField, FieldError, PasswordField, VerificationField } from "@/components/auth/AuthCard";
import { Landing } from "@/components/play/Landing";
import { DevicePicker, ProfileSummary, StreamingCard } from "@/components/play/ProfileCards";

const pricing = {
  dayPassCoins: 150,
  dailyPrizeCoins: [8000, 3000, 0],
  monthlyPrizeCoins: [90000, 40000],
  monthlyMinPassDays: 15,
};

describe("Landing page", () => {
  it("shows the daily total, paid places, monthly first prize and pass terms", () => {
    const html = render(<Landing signedIn={false} pricing={pricing} />);
    expect(html).toContain("11,000");
    expect(html).toContain("Shared by the top 2");
    expect(html).toContain("90,000");
    expect(html).not.toContain("130,000");
    expect(html).toContain("15 pass days");
    expect(html).toContain("150 coins");
    expect(html).toContain('href="/register"');
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/leaderboard?period=month"');
  });

  it("takes returning players to Play even when pricing is unavailable", () => {
    const html = render(<Landing signedIn />);
    expect(html).toContain('href="/play"');
    expect(html).not.toContain('href="/register"');
    expect(html).not.toContain("₦");
    expect(html).toContain("See daily rankings");
  });

  it("does not invent a winner count when no place is funded", () => {
    const html = render(<Landing signedIn pricing={{ ...pricing, dailyPrizeCoins: [0] }} />);
    expect(html).not.toContain("Shared by the top");
    expect(html).not.toContain("Winner takes all");
  });
});

describe("Authentication screens", () => {
  it("keeps sign-in autofill, visibility toggle and password recovery available", () => {
    const html = render(
      <AuthCard variant="login" title="Welcome back">
        <EmailField value="" onChange={() => {}} />
        <PasswordField mode="login" value="" onChange={() => {}} />
      </AuthCard>,
    );
    expect(html).toContain("/play/jersey.svg");
    expect(html).toMatch(/autocomplete="email"/i);
    expect(html).toMatch(/autocomplete="current-password"/i);
    expect(html).toContain("Show password");
    expect(html).toContain('href="/forgot-password"');
  });

  it("requires new passwords for both sign-up and reset", () => {
    for (const mode of ["register", "reset"] as const) {
      const html = render(<PasswordField mode={mode} value="" onChange={() => {}} />);
      expect(html).toMatch(/autocomplete="new-password"/i);
      expect(html).toMatch(/minlength="8"/i);
      expect(html).toContain('aria-describedby="password-hint"');
      expect(html).not.toContain("Forgot password?");
    }
  });

  it("uses a single numeric code field and announces invalid codes", () => {
    const html = render(
      <AuthCard variant="verify" title="Check your email">
        <VerificationField value="012345" invalid disabled={false} onChange={() => {}} />
        <FieldError message="Incorrect code" />
      </AuthCard>,
    );
    expect(html).toContain("/play/mail.svg");
    expect(html.match(/<input/g)).toHaveLength(1);
    expect(html).toMatch(/inputmode="numeric"/i);
    expect(html).toMatch(/autocomplete="one-time-code"/i);
    expect(html).toContain('value="012345"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('role="alert"');
  });

  it("disables submission while waiting or when required input is incomplete", () => {
    const props = { label: "Verify", busyLabel: "Verifying…" };
    const busy = render(<AuthSubmit pending {...props} />);
    expect(busy).toContain("Verifying…");
    expect(busy).toContain('aria-busy="true"');
    expect(busy).toContain('disabled=""');
    expect(render(<AuthSubmit pending={false} disabled {...props} />)).toContain('disabled=""');
    expect(render(<FieldError message={null} />)).toBe("");
  });
});

describe("Profile cards", () => {
  const player = {
    phone: "2348031234567",
    displayName: "Account",
    profile: { inGameName: "Ace10", platform: "IOS" as const },
    hasDayPass: true,
    balanceCoins: 1250,
    prices: { dayPassCoins: 150 },
  };

  it("shows the saved IGN, local phone, wallet and active pass", () => {
    const html = render(<ProfileSummary status={player} email="player@example.com" />);
    expect(html).toContain("Ace10");
    expect(html).toContain("08031234567");
    expect(html).toContain("1,250");
    expect(html).toContain("Until midnight");
    expect(html).toContain('href="/wallet"');
    expect(html).toContain('href="/play"');
  });

  it("offers a pass to a new player without showing a saved IGN", () => {
    const status = { ...player, profile: null, phone: null, hasDayPass: false };
    const html = render(<ProfileSummary status={status} email="player@example.com" />);
    expect(html).toContain("Account");
    expect(html).toContain("150 coins");
    expect(html).toContain("Get a pass");
    expect(html).not.toContain("Until midnight");
  });

  it("distinguishes an optional unset device from a selected device", () => {
    const empty = render(<DevicePicker platform={null} onChange={() => {}} />);
    expect(empty).not.toContain('aria-pressed="true"');
    const selected = render(<DevicePicker platform="IOS" onChange={() => {}} />);
    expect(selected.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(selected).toContain("iOS");
  });

  it("explains the shared kickoff requirement without requiring a connection on profile", () => {
    const html = render(<StreamingCard linked={false} />);
    expect(html).toContain("One player must go live before kickoff");
    expect(html).toContain("or in the match room");
    expect(html).toContain("Link Twitch");
    expect(html).toContain("Link YouTube");
    const linked = render(<StreamingCard linked />);
    expect(linked).toContain("Streaming account linked");
    expect(linked).not.toContain("Link Twitch");
  });
});
