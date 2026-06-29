"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const AntiPatternsVisualizer = dynamic(() => import("./AntiPatternsVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// 🚩 SMELL: God object + service locator + magic values
class OrderManager {
  process(order) {
    if (order.status === 3) {                  // magic number
      const repo = Locator.get("OrderRepo");   // hidden dependency
      const mailer = Locator.get("Mailer");    // hidden dependency
      // ...validation, tax, payment, inventory, email, pdf — all here
    }
  }
}

// ✅ REFACTORED: SRP + dependency injection + named constants
class PlaceOrder {
  constructor(
    private repo: OrderRepository,             // explicit, testable
    private payments: PaymentService,
    private mailer: Mailer,
  ) {}
  async execute(order: Order) {
    if (order.status !== OrderStatus.Pending) return;   // named
    await this.payments.charge(order);
    await this.repo.save(order);
    await this.mailer.sendConfirmation(order);
  }
}`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "What Makes Something an Anti-Pattern",
    body: "An anti-pattern is a commonly-used 'solution' that looks reasonable but reliably leads to negative consequences — harder maintenance, more bugs, tighter coupling. Unlike a simple mistake, it's a recurring trap that feels right in the moment, which is exactly why naming them matters.",
  },
  {
    title: "Structural Smells",
    body: "God Object (one class doing everything), Spaghetti Code (no structure, tangled flow), and Copy-Paste duplication erode the structure of a codebase. They concentrate change risk and make every modification dangerous. The cure is almost always Single Responsibility and extracting cohesive units.",
  },
  {
    title: "Coupling & Dependency Smells",
    body: "Service Locator and Singleton abuse hide dependencies behind global access, making code untestable and surprising. They mask what a class actually needs. The fix is explicit Dependency Injection — declare what you depend on so it's visible, required, and substitutable.",
  },
  {
    title: "Judgment Smells",
    body: "Premature Optimization (complexity before measurement), Golden Hammer (forcing a favorite tool everywhere), and over-engineering (patterns for problems you don't have) come from misapplied effort. The antidote is measuring before optimizing and choosing tools by the problem, not by habit.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "God Object", definition: "A class that knows/does too much, becoming a change magnet. Cured by splitting along responsibilities.", icon: "👑" },
  { term: "Service Locator", definition: "Pulling dependencies from a global registry, hiding them. Prefer explicit constructor injection.", icon: "🧭" },
  { term: "Magic Values", definition: "Unexplained literals (3, 86400) scattered in code. Replace with named constants/enums.", icon: "🔮" },
  { term: "Premature Optimization", definition: "Adding complexity for performance before profiling proves it's needed. Measure first.", icon: "⏱️" },
  { term: "Golden Hammer", definition: "Forcing one familiar tool/pattern onto every problem regardless of fit.", icon: "🔨" },
  { term: "Code Smell", definition: "A surface symptom (long method, duplication, deep nesting) hinting at a deeper design problem.", icon: "👃" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The 4,000-Line Class Nobody Wants to Touch",
    scenario: "A core OrderManager class has grown to 4,000 lines with 60 methods and 25 injected dependencies. Every feature edits it, merge conflicts are constant, and a small change keeps breaking unrelated functionality.",
    problem: "It's a textbook God Object: all responsibilities concentrated in one place. There are no seams to test in isolation, the blast radius of any change is the whole class, and developers fear modifying it.",
    solution: "Incrementally extract cohesive responsibilities into focused classes (validation, tax, payment, notification), each with a single reason to change, behind clear interfaces. Use the existing tests (or add characterization tests first) to refactor safely, shrinking the God Object until it's a thin coordinator or gone.",
    takeaway: "God Objects are paid down by applying Single Responsibility incrementally. Extract one cohesive concern at a time behind tests — you don't need a big-bang rewrite to escape a change-magnet class.",
  },
  {
    title: "Optimizing the Wrong 97%",
    scenario: "A team spent a sprint hand-rolling a custom cache and bit-packing a data structure to speed up a feature. Performance didn't improve — because the real bottleneck was an N+1 query elsewhere they never measured.",
    problem: "Premature optimization: effort went into complex 'fast' code based on intuition, adding unreadable complexity to a path that wasn't hot, while the actual bottleneck went unexamined.",
    solution: "Profile first. A profiler immediately pointed at the N+1 query; fixing it with eager loading gave a 10× speedup in an afternoon. The premature micro-optimizations were reverted to restore readability.",
    takeaway: "Always measure before optimizing. Most time is spent in a tiny fraction of the code — profile to find it, optimize there, and keep everything else simple and readable.",
  },
];

export default function AntiPatternsPage() {
  return (
    <MotionFade>
      <Section
        title="Anti-Patterns & Code Smells"
        subtitle="The recurring traps that quietly rot a codebase — God objects, service locators, magic values, premature optimization — and the fundamentals that cure each one."
      >
        <AntiPatternsVisualizer />
        <ConceptExplainer
          overview="Anti-patterns are common approaches that seem helpful but reliably make software worse: harder to change, test, and reason about. Code smells are the surface symptoms that warn you one is forming. Learning to recognize them — and knowing that most are cured by the same fundamentals (single responsibility, explicit dependencies, good naming, measuring before optimizing) — is what keeps a codebase healthy over years."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Smell vs refactor", code: CODE_EXAMPLE }}
          whyItMatters="Spotting anti-patterns is a core skill in code review and a frequent interview topic ('what's wrong with this code?'). Naming them gives teams a shared language to discuss design problems, and recognizing them early prevents the slow accumulation of technical debt that eventually grinds a project to a halt."
          pitfalls={[
            "Treating these as rigid rules — context matters; a 'smell' is a prompt to look closer, not an automatic defect.",
            "Over-correcting into the opposite anti-pattern (e.g. so many tiny classes you get 'lasagna code' and over-abstraction).",
            "Refactoring without tests — changing structure safely requires a safety net.",
            "Calling something an anti-pattern to win an argument rather than to improve maintainability.",
            "Chasing every smell at once instead of paying down the highest-risk debt incrementally.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
