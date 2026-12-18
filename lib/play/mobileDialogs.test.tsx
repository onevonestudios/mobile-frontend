import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup as render } from "react-dom/server";
import { SavedIgn } from "@/components/match/GametagDialog";
import { PassSummary } from "@/components/play/DayPassSubscribeDialog";
import { PhoneField } from "@/components/play/PhoneOnboardingDialog";
import { MobileButton } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { MobileDialogHeader } from "@/components/ui/mobile-dialog";

describe("Play dialog system", () => {
  // Radix portals mount only in the browser. Render the header inside the actual root context.
  it("provides a Radix title and description with decorative art for every tone", () => {
    for (const [tone, art] of [
      ["mint", "ticket"], ["blue", "phone"], ["peach", "whistle"], ["lilac", "mail"],
    ] as const) {
      const html = render(
        <Dialog defaultOpen>
          <MobileDialogHeader tone={tone} art={art} title="Match pass" description="Play until midnight." />
        </Dialog>,
      );
      expect(html).toMatch(/<h2 [^>]*id="[^"]+"[^>]*>Match pass<\/h2>/);
      expect(html).toMatch(/<p [^>]*id="[^"]+"[^>]*>Play until midnight\.<\/p>/);
      expect(html).toContain(`bg-play-${tone}`);
      expect(html).toContain(`/play/${art}.svg`);
      expect(html).toContain('alt=""');
    }
  });

  it("keeps pending destructive actions disabled and distinct from dismissal", () => {
    const html = render(
      <Dialog>
        <MobileButton tone="danger" disabled aria-busy>Ending match…</MobileButton>
        <DialogClose asChild><MobileButton tone="secondary">Keep waiting</MobileButton></DialogClose>
      </Dialog>,
    );
    expect(html.match(/<button /g)).toHaveLength(2);
    expect(html).toMatch(/<button (?=[^>]*disabled)(?=[^>]*aria-busy="true")(?=[^>]*bg-play-danger)/);
    expect(html).toMatch(/<button [^>]*min-h-12[^>]*>Keep waiting/);
    expect(html).toContain("bg-white");
    expect(html).not.toContain("bg-primary");
    expect(html).not.toContain("hover:bg-play-hover");
  });

  it("renders navigation as one link with no nested button", () => {
    const html = render(<MobileButton asChild><a href="/wallet">Top up</a></MobileButton>);
    expect(html).toContain('href="/wallet"');
    expect(html).toContain("bg-primary");
    expect(html).toContain("text-primary-foreground");
    expect(html).toContain("hover:bg-play-hover");
    expect(html).not.toContain("text-white");
    expect(html).toContain("min-h-14");
    expect(html).not.toContain("<button");
  });
});

describe("Mobile dialog content", () => {
  it("shows the exact shortfall and payment alternatives only below the pass price", () => {
    const short = render(<PassSummary price={150} balance={149} />);
    expect(short).toContain("You need 1 coin more");
    expect(short).toContain("airtime");
    expect(short).toContain('role="status"');
    const exact = render(<PassSummary price={150} balance={150} />);
    expect(exact.match(/150 coins/g)).toHaveLength(2);
    expect(exact).not.toContain("You need");
  });

  it("preserves the local number and telephone autofill in both entry points", () => {
    for (const id of ["vas-phone", "onboard-phone"]) {
      const html = render(<PhoneField id={id} value="08031234567" onChange={() => {}} />);
      expect(html).toContain(`for="${id}"`);
      expect(html).toContain(`id="${id}"`);
      expect(html).toContain('type="tel"');
      expect(html).toMatch(/autocomplete="tel"/i);
      expect(html).toContain('value="08031234567"');
    }
  });

  it("displays the full saved name with Edit instead of forcing a new entry", () => {
    const name = "X".repeat(50);
    const html = render(<SavedIgn name={name} onEdit={() => {}} />);
    expect(html).toContain(name);
    expect(html).toContain("Edit");
    expect(html).not.toContain("truncate");
    expect(html).not.toContain("<input");
  });
});
