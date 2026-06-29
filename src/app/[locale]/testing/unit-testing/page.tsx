"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const UnitTestingVisualizer = dynamic(() => import("./UnitTestingVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// A focused unit test: Arrange–Act–Assert, one behavior per test.
describe("applyDiscount", () => {
  it("subtracts the percentage of the price", () => {
    // Arrange — set up inputs and the system under test
    const price = 100, rate = 0.2;

    // Act — invoke exactly ONE thing
    const result = applyDiscount(price, rate);

    // Assert — verify the observable outcome
    expect(result).toBe(80);
  });

  // Name tests by behavior, and cover edge cases as separate tests:
  it("throws on a negative rate", () => {
    expect(() => applyDiscount(100, -0.1)).toThrow();
  });
});`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "What a Unit Test Is",
    body: "A unit test verifies a single small piece of behavior — usually one method or class — in isolation from the rest of the system. Good unit tests are FIRST: Fast (milliseconds), Isolated (no shared state), Repeatable (deterministic), Self-validating (clear pass/fail), and Timely (written close to the code).",
  },
  {
    title: "Arrange–Act–Assert",
    body: "The AAA pattern structures every test into three clear phases: Arrange the inputs and the object under test, Act by calling exactly one thing, and Assert the expected outcome. One logical assertion per test keeps failures unambiguous — you know immediately what broke.",
  },
  {
    title: "Isolation & Test Doubles",
    body: "A unit test should exercise the unit, not its dependencies. Replace collaborators (databases, HTTP, clock) with test doubles — stubs (canned return values), mocks (verify interactions), and fakes (lightweight working implementations) — so the test is fast, deterministic, and focused on the unit's own logic.",
  },
  {
    title: "The Test Pyramid",
    body: "Unit tests form the broad base of the test pyramid: many fast, cheap unit tests; fewer integration tests; and a small number of slow, end-to-end tests at the top. This distribution gives fast feedback and pinpoints failures, while still verifying that components work together.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Unit", definition: "The smallest testable piece — typically one method or class — tested in isolation from its collaborators.", icon: "🧪" },
  { term: "Arrange–Act–Assert", definition: "The three-phase structure of a readable test: set up, do one thing, verify the outcome.", icon: "📐" },
  { term: "FIRST", definition: "Fast, Isolated, Repeatable, Self-validating, Timely — the properties of good unit tests.", icon: "⚡" },
  { term: "Test Double", definition: "A stand-in for a real dependency: stub (returns data), mock (verifies calls), fake (working lite impl), spy.", icon: "🎭" },
  { term: "Test Pyramid", definition: "Many fast unit tests, fewer integration tests, very few slow E2E tests — balanced feedback and confidence.", icon: "🔺" },
  { term: "Behavior, Not Implementation", definition: "Assert observable outcomes, not internal details, so refactoring doesn't break correct tests.", icon: "🎯" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Edge Case That Slipped to Production",
    scenario: "A discount calculation worked for normal inputs but silently misbehaved for a 100% discount and for negative quantities, causing wrong totals that customers noticed before the team did.",
    problem: "Manual testing only exercised the happy path. The edge cases (boundaries, zero, negatives, nulls) were never checked, and there was no automated safety net to catch them or prevent regressions.",
    solution: "Write focused unit tests for the calculation: the normal case, the boundaries (0% and 100%), and invalid inputs (negative rate/quantity throwing). Each is a tiny AAA test. They run in milliseconds on every commit, documenting the rules and catching regressions instantly.",
    takeaway: "Unit tests shine on logic with branches and edge cases. Cover the boundaries and invalid inputs explicitly — that's where bugs hide, and where a fast red test pays for itself many times over.",
  },
  {
    title: "Tests That Broke on Every Refactor",
    scenario: "A team had unit tests, but every internal refactor — even one that didn't change behavior — turned dozens of tests red, so developers started avoiding refactoring and eventually deleting tests.",
    problem: "The tests asserted implementation details (which private methods were called, internal field values) instead of observable behavior. They were coupled to how the code worked, not what it did, making them brittle.",
    solution: "Rewrite tests to assert outcomes through the public API — given these inputs, expect this result or this thrown error — and replace interaction-heavy mocking with checking the actual output. Now refactors that preserve behavior keep the tests green.",
    takeaway: "Test behavior, not implementation. Tests coupled to internals punish refactoring; tests that assert observable outcomes give you the freedom to improve the code safely.",
  },
];

export default function UnitTestingPage() {
  return (
    <MotionFade>
      <Section
        title="Unit Testing Fundamentals"
        subtitle="Verifying one piece of behavior in isolation — the Arrange-Act-Assert structure, test doubles, the FIRST properties, and the test pyramid that balances speed with confidence."
      >
        <UnitTestingVisualizer />
        <ConceptExplainer
          overview="Unit tests verify small, isolated pieces of behavior quickly and deterministically. Structured with Arrange-Act-Assert and kept FIRST (fast, isolated, repeatable, self-validating, timely), they form the broad base of the test pyramid — giving developers instant feedback, documenting intent, and catching regressions the moment they're introduced."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Arrange–Act–Assert test", code: CODE_EXAMPLE }}
          whyItMatters="Unit tests are the foundation of a maintainable codebase and a confident refactoring culture, and they're a baseline expectation in interviews and professional teams. Knowing how to write isolated, behavior-focused tests — and how they fit the test pyramid — is what makes fast, safe iteration possible."
          pitfalls={[
            "Testing implementation details instead of behavior — brittle tests that break on every refactor.",
            "Over-mocking until tests just verify the mocks, not real logic (tests that can't fail meaningfully).",
            "Multiple unrelated assertions per test, so a failure doesn't tell you what actually broke.",
            "Skipping edge cases (boundaries, nulls, errors) and only testing the happy path.",
            "Slow or order-dependent 'unit' tests that touch real I/O, shared state, or the clock — they're not really unit tests.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
