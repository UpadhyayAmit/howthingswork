"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const CleanArchVisualizer = dynamic(() => import("./CleanArchVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// The dependency rule via ports & adapters.
// Use case depends on an interface it OWNS — not on the database.

// --- core (use cases layer) ---
interface OrderRepository {                 // a "port" defined inward
  save(order: Order): Promise<void>;
}

class PlaceOrder {                          // application business rule
  constructor(private repo: OrderRepository) {}
  async execute(cmd: PlaceOrderCommand) {
    const order = Order.create(cmd.items);  // entity enforces invariants
    await this.repo.save(order);
    return order.id;
  }
}

// --- outer (interface adapters layer) ---
class SqlOrderRepository implements OrderRepository { /* Postgres */ }

// --- composition root (frameworks layer) ---
const useCase = new PlaceOrder(new SqlOrderRepository());
// Swap to MongoOrderRepository and PlaceOrder never changes.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Concentric Layers",
    body: "Code is organized in rings: Entities (core domain) at the center, then Use Cases (application rules), then Interface Adapters (controllers, presenters, repository implementations), then Frameworks & Drivers (web, DB, UI) on the outside. The center is the most stable; the edges are the most volatile.",
  },
  {
    title: "The Dependency Rule",
    body: "Source-code dependencies point only inward. Outer layers may depend on inner ones, never the reverse. Entities know nothing about use cases; use cases know nothing about the web or database. This single rule is what makes the architecture 'clean'.",
  },
  {
    title: "Dependency Inversion at the Boundaries",
    body: "But a use case still needs to save data, which lives in an outer layer. The trick: the use case defines an interface (a 'port') and the outer layer implements it (an 'adapter'). At runtime the concrete adapter is injected — so control flows outward while dependencies still point inward.",
  },
  {
    title: "Frameworks Are Details",
    body: "The web framework, ORM, database, and UI are plugins at the edge, not the foundation. Because the core depends only on abstractions, you can swap Express for Fastify, Postgres for Mongo, or REST for gRPC without touching a single business rule — and you can test the core with zero infrastructure.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Dependency Rule", definition: "Source dependencies point only inward, toward higher-level policy. The non-negotiable core of clean architecture.", icon: "➡️" },
  { term: "Entities", definition: "Enterprise-wide business objects and rules. The innermost, most stable layer — pure domain, no framework.", icon: "💎" },
  { term: "Use Cases", definition: "Application-specific rules that orchestrate entities to fulfill one user action. Depend only on entities.", icon: "⚙️" },
  { term: "Ports & Adapters", definition: "Interfaces defined by the core (ports) and implemented by outer layers (adapters). Aka Hexagonal Architecture.", icon: "🔌" },
  { term: "Interface Adapters", definition: "Controllers, presenters, and repository implementations that translate between the outside world and use cases.", icon: "🔄" },
  { term: "Composition Root", definition: "The single outer place where concrete implementations are wired into the abstractions (the DI container).", icon: "🌱" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Business Logic Trapped in Controllers",
    scenario: "A 'quick' API put all the order logic directly in the Express route handlers, with raw SQL inline. Now the rules can only run inside an HTTP request, can't be reused by a background job, and unit tests need a running web server and database.",
    problem: "There's no separation between delivery (HTTP), application rules, and data access. The business logic is coupled to the framework and the database, so it isn't reusable or testable in isolation — every change risks the web layer.",
    solution: "Extract use-case classes (PlaceOrder, CancelOrder) that depend on repository interfaces. Controllers become thin: parse input, call the use case, format output. The same use cases now run from a queue worker or CLI, and unit tests exercise them with in-memory repositories — no HTTP, no DB.",
    takeaway: "Keep business rules independent of the delivery mechanism. Thin controllers calling framework-agnostic use cases make logic reusable across HTTP/jobs/CLI and trivially testable.",
  },
  {
    title: "Swapping the Database Without a Rewrite",
    scenario: "A product needs to migrate from a SQL database to a document store for one bounded context, but the team fears it means touching business logic everywhere.",
    problem: "In a typical layered app where services call the ORM directly, the persistence technology leaks into the business code, so a storage change ripples through the whole codebase.",
    solution: "Because the core only depends on repository interfaces (ports), they write a new adapter (MongoOrderRepository) implementing the same interface and change one line at the composition root. The use cases and entities are untouched — the database really was just a detail.",
    takeaway: "When the core depends on abstractions it owns, infrastructure becomes swappable. Clean architecture's payoff is exactly this: changing a 'detail' like the database doesn't change the business rules.",
  },
];

export default function CleanArchitecturePage() {
  return (
    <MotionFade>
      <Section
        title="Clean Architecture"
        subtitle="How layering and the dependency rule keep business logic independent of frameworks, databases, and UI — so the core stays stable, testable, and swappable."
      >
        <CleanArchVisualizer />
        <ConceptExplainer
          overview="Clean Architecture (and its cousins Hexagonal / Ports & Adapters and Onion Architecture) organizes code into concentric layers with one rule: dependencies point inward, toward the stable business core. Frameworks, databases, and UI become replaceable plugins at the edge. The result is software whose most important code — the business rules — doesn't depend on, and can't be broken by, the volatile details around it."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Ports & adapters", code: CODE_EXAMPLE }}
          whyItMatters="Clean Architecture is the dominant way large .NET and enterprise systems are structured, and it's a frequent interview and design-review topic. Its real payoff is changeability: business rules you can unit-test without infrastructure, frameworks you can swap without a rewrite, and a codebase whose structure screams its purpose rather than its framework."
          pitfalls={[
            "Over-layering small projects — the ceremony of 4 layers and mappers can dwarf the actual logic.",
            "Leaking framework or ORM types into the core (e.g. EF entities as domain models) — breaks independence.",
            "Letting an inner layer reference an outer one 'just this once' — one violation erodes the whole dependency rule.",
            "Anemic entities with all logic in services — the domain core ends up empty.",
            "Mapping fatigue: so many DTO↔entity conversions that developers route around the architecture.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
