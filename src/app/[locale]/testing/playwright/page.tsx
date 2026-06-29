"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const PlaywrightVisualizer = dynamic(() => import("./PlaywrightVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `import { test, expect } from "@playwright/test";

test("user can sign in and see the dashboard", async ({ page }) => {
  await page.goto("/login");

  // Query by ACCESSIBLE role/label — robust to markup changes,
  // not brittle CSS selectors like ".btn-primary > span:nth-child(2)"
  await page.getByLabel("Email").fill("a@b.com");
  await page.getByLabel("Password").fill("secret");
  await page.getByRole("button", { name: "Sign in" }).click();

  // Web-first assertion AUTO-WAITS: polls until visible (or times out).
  // No page.waitForTimeout(800) guessing → no flakiness.
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

// Page Object Model keeps tests readable and selectors in one place:
class LoginPage {
  constructor(private page: Page) {}
  async signIn(email: string, pw: string) {
    await this.page.getByLabel("Email").fill(email);
    await this.page.getByLabel("Password").fill(pw);
    await this.page.getByRole("button", { name: "Sign in" }).click();
  }
}`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Test Like a Real User",
    body: "End-to-end tests drive a real browser through complete user journeys — navigate, fill forms, click, and verify what's on screen — against the fully running application (frontend + backend + database). They give the highest confidence that the system actually works, because they exercise everything together.",
  },
  {
    title: "Auto-Waiting Kills Flakiness",
    body: "Modern web apps are asynchronous, so the classic E2E failure is timing: the test clicks before an element is ready. Playwright's web-first assertions auto-wait — they poll for the element to be visible/actionable up to a timeout — so you never sprinkle fragile, fixed waitForTimeout sleeps that either waste time or fail intermittently.",
  },
  {
    title: "Resilient Locators",
    body: "Tests should find elements the way a user (or screen reader) does: by role, label, text, or test-id — not by brittle CSS/XPath tied to implementation. getByRole('button', { name: 'Sign in' }) survives restyling and refactors that break .btn-primary selectors, and it nudges you toward accessible markup.",
  },
  {
    title: "Page Objects & CI",
    body: "The Page Object Model wraps each page's locators and actions in a class, so tests read like user stories and selectors live in one place — change the UI, fix one object. In CI, E2E suites run headless across browsers, capture traces/videos/screenshots on failure, and run in parallel — but stay small (the pyramid's tip) because they're the slowest tests.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "End-to-End (E2E)", definition: "Tests that drive a real browser through full user journeys against the whole running system.", icon: "🧭" },
  { term: "Auto-Waiting", definition: "Assertions/actions that poll until an element is ready, eliminating fixed-sleep flakiness.", icon: "⏳" },
  { term: "Web-First Assertions", definition: "expect(locator).toBeVisible() etc. — they retry until the condition holds or time out.", icon: "✅" },
  { term: "Role-Based Locators", definition: "Finding elements by accessible role/label/text rather than brittle CSS selectors.", icon: "🏷️" },
  { term: "Page Object Model", definition: "Encapsulating a page's locators and actions in a class so tests are readable and maintainable.", icon: "📄" },
  { term: "Trace / Video", definition: "Playwright artifacts captured on failure (DOM snapshots, network, video) for fast debugging in CI.", icon: "🎬" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Flaky Suite Nobody Trusted",
    scenario: "An older Selenium E2E suite failed randomly ~15% of CI runs. Engineers learned to just hit 'retry', real failures hid among the noise, and eventually the suite was disabled — leaving the critical paths untested.",
    problem: "The tests relied on fixed sleeps (Thread.Sleep / waitForTimeout) to wait for async UI. Too short caused failures on slow runs; too long made the suite crawl. The flakiness destroyed trust in the entire safety net.",
    solution: "Rewrite the critical journeys in Playwright using auto-waiting web-first assertions and role-based locators, with traces captured on failure. Tests wait exactly as long as needed and no more, eliminating timing flakiness, and the suite becomes fast and reliable enough to gate deploys again.",
    takeaway: "Flaky E2E tests are worse than none — they erode trust. Auto-waiting (not fixed sleeps) and resilient locators are what make a browser suite reliable enough to actually depend on.",
  },
  {
    title: "Brittle Selectors Broke on Every Restyle",
    scenario: "E2E tests located elements by CSS like div.card > button.btn-primary. A routine design refactor that changed class names broke 40 tests overnight, even though the app worked perfectly for users.",
    problem: "Tests were coupled to implementation details (CSS structure), so cosmetic changes caused mass false failures. Maintenance cost ballooned and discouraged UI improvements.",
    solution: "Switch to user-facing locators — getByRole, getByLabel, getByText, or stable data-testid — and centralize them in Page Objects. Now restyling doesn't touch behavior-based locators, and when markup truly changes, fixing one Page Object updates every test that uses it.",
    takeaway: "Locate elements the way users and screen readers do (role/label/text), not by CSS structure. Resilient locators plus Page Objects make E2E tests survive UI refactors and slash maintenance.",
  },
];

export default function PlaywrightPage() {
  return (
    <MotionFade>
      <Section
        title="E2E Testing with Playwright"
        subtitle="Driving a real browser through full user journeys — auto-waiting that kills flakiness, role-based locators that survive refactors, the Page Object Model, and CI integration."
      >
        <PlaywrightVisualizer />
        <ConceptExplainer
          overview="End-to-end tests verify complete user journeys through a real browser against the fully running system — the highest-confidence (and slowest) tests. Playwright makes them reliable with auto-waiting web-first assertions that eliminate timing flakiness, and resilient role-based locators that survive UI refactors. The Page Object Model keeps them maintainable, and they sit at the small tip of the test pyramid."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Playwright test + Page Object", code: CODE_EXAMPLE }}
          whyItMatters="E2E tests are the ultimate proof that critical flows (signup, checkout, login) actually work for users, and Playwright has become the modern standard. Knowing how auto-waiting eliminates flakiness, why role-based locators matter, and how to keep E2E suites small and maintainable is increasingly expected of full-stack and QA engineers."
          pitfalls={[
            "Fixed sleeps (waitForTimeout) instead of auto-waiting assertions — the #1 source of flaky E2E tests.",
            "Brittle CSS/XPath locators tied to markup, so restyles cause mass false failures.",
            "Too many E2E tests (an inverted pyramid) — slow CI, hard to debug; push logic down to unit/integration.",
            "Tests that depend on each other or on shared/production data, causing order-dependent flakiness.",
            "Not capturing traces/videos on failure, making intermittent CI failures painful to diagnose.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
