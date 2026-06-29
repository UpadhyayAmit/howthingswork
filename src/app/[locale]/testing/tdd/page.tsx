"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const TddVisualizer = dynamic(() => import("./TddVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// 1) RED — write a failing test that specifies the next behavior.
test("fizzbuzz(3) is Fizz", () => {
  expect(fizzbuzz(3)).toBe("Fizz");   // ❌ fails — not implemented yet
});

// 2) GREEN — the MINIMAL code to pass. Resist gold-plating.
function fizzbuzz(n) {
  if (n % 3 === 0) return "Fizz";
  return String(n);
}                                      // ✅ all tests pass

// 3) REFACTOR — improve design with the green suite as a safety net.
function fizzbuzz(n) {
  let s = "";
  if (n % 3 === 0) s += "Fizz";
  if (n % 5 === 0) s += "Buzz";
  return s || String(n);               // ✅ still green
}

// Repeat the tiny RED → GREEN → REFACTOR loop for each new requirement.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "RED — Test First",
    body: "Before writing any production code, you write a small test for the next bit of behavior — and watch it fail. This proves the test actually tests something, and forces you to think about the desired API and outcome from the caller's perspective first.",
  },
  {
    title: "GREEN — Make It Pass",
    body: "Write the simplest possible code to make the failing test pass — even something naive. The goal is a green bar quickly, not elegance. This discipline stops you from writing speculative code that no test requires (YAGNI in action).",
  },
  {
    title: "REFACTOR — Improve the Design",
    body: "With all tests green, clean up: remove duplication, rename, restructure — confident that the tests will catch any regression. This is where good design emerges incrementally. The tests act as a safety net that makes refactoring fearless rather than risky.",
  },
  {
    title: "Repeat in Tiny Steps",
    body: "Loop the cycle for each new requirement, in small increments. The result is comprehensive tests written alongside the code (not bolted on later), a design shaped by real usage, and a suite you trust. TDD is a design discipline as much as a testing one.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Red-Green-Refactor", definition: "The TDD cycle: failing test → minimal passing code → clean up, repeated in tiny steps.", icon: "🔁" },
  { term: "Test First", definition: "Writing the test before the implementation, so it specifies behavior and is proven to fail meaningfully.", icon: "1️⃣" },
  { term: "Minimal Implementation", definition: "Writing only enough code to pass the current test — avoiding speculative, untested code (YAGNI).", icon: "✂️" },
  { term: "Safety Net", definition: "The growing green suite that lets you refactor aggressively without fear of breaking behavior.", icon: "🥅" },
  { term: "Emergent Design", definition: "Architecture that arises incrementally from real requirements and refactoring, not big upfront design.", icon: "🌱" },
  { term: "Baby Steps", definition: "Small cycles keep feedback tight and the code always in a known-good (green) state.", icon: "👣" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Untangling a Gnarly Algorithm",
    scenario: "A developer must implement a complex pricing/discount engine with many interacting rules and edge cases. Writing it all at once produces a tangle that's hard to verify and debug.",
    problem: "Complex logic written in one big push is error-prone and hard to test after the fact; bugs in edge cases hide until production, and there's no clear specification of intended behavior.",
    solution: "Use TDD: capture each rule as a small failing test, implement the minimum to pass, then refactor. The rules accumulate as executable specifications, edge cases are handled one at a time, and the design emerges cleanly. At the end there's a complete, trustworthy test suite.",
    takeaway: "TDD excels for logic-heavy code with many rules and edge cases. Driving it test-by-test produces correct, well-specified, well-factored code and a comprehensive suite — instead of a big-bang implementation you can't fully trust.",
  },
  {
    title: "Refactoring Legacy Code Safely",
    scenario: "A team needs to refactor a critical but messy module. They're afraid to touch it because there are no tests and any change could silently break behavior.",
    problem: "Without tests, refactoring is gambling — you can't tell whether a change preserved behavior. Fear of breakage leads to code rot, since nobody dares improve the module.",
    solution: "Apply the TDD mindset in reverse: first add characterization tests that pin down current behavior (RED until they capture it, then GREEN), establishing a safety net. Then refactor in small steps, re-running the suite after each change to confirm behavior is unchanged.",
    takeaway: "Tests are what make refactoring safe. Even on legacy code, building a test safety net first turns risky rewrites into confident, incremental improvements — the core value TDD bakes in from the start.",
  },
];

export default function TddPage() {
  return (
    <MotionFade>
      <Section
        title="Test-Driven Development (TDD)"
        subtitle="Writing the test before the code — the Red-Green-Refactor cycle, minimal implementations, emergent design, and when TDD genuinely helps versus when it gets in the way."
      >
        <TddVisualizer />
        <ConceptExplainer
          overview="Test-Driven Development is a discipline where you write a failing test first (RED), write the minimal code to pass it (GREEN), then refactor with the tests as a safety net (REFACTOR) — repeated in tiny cycles. It's as much a design practice as a testing one: tests specify behavior up front, code stays minimal, and a clean design emerges incrementally alongside a comprehensive, trustworthy suite."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Red → Green → Refactor", code: CODE_EXAMPLE }}
          whyItMatters="TDD is a well-known professional practice and frequent interview/discussion topic. Its real payoff — tests written with the code, designs shaped by usage, and the confidence to refactor — is valuable even if you don't follow it dogmatically. Knowing when it shines (logic-heavy code) and when it hinders (exploratory/UI work) is the mark of pragmatic judgment."
          pitfalls={[
            "Dogmatic TDD everywhere — it fits logic-heavy code far better than exploratory spikes or UI layout work.",
            "Writing huge tests or skipping the 'see it fail' step, so you don't know the test actually tests anything.",
            "Never refactoring — stopping at GREEN leaves the duplication and mess TDD was meant to clean up.",
            "Testing implementation details, producing brittle tests that fight the refactor step.",
            "Treating TDD as merely 'writing tests' rather than a design feedback loop — missing most of its value.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
