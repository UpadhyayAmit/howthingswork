"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const DddVisualizer = dynamic(() => import("./DddVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// The aggregate root is the ONLY entry point — it guards invariants.
class Order {                          // aggregate root (entity)
  private lines: OrderLine[] = [];     // child entities — never exposed raw
  private status = OrderStatus.Draft;

  // behavior, not setters — rules live with the data
  addLine(product: Product, qty: number) {
    if (this.status !== OrderStatus.Draft) throw new Error("order is locked");
    if (this.lines.length >= 5) throw new Error("max 5 lines");
    if (qty < 1) throw new Error("qty must be >= 1");
    this.lines.push(new OrderLine(product.id, qty, product.price));
  }

  confirm() {
    if (this.lines.length === 0) throw new Error("empty order");
    this.status = OrderStatus.Confirmed;
    this.raise(new OrderConfirmed(this.id));   // domain event
  }

  get total(): Money {                 // Money is a value object (immutable)
    return this.lines.reduce((s, l) => s.add(l.subtotal), Money.zero());
  }
}`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Model the Domain, Not the Database",
    body: "DDD puts the business domain at the center. You build a model in code that mirrors how domain experts think and talk — using a shared 'ubiquitous language' so the same words mean the same thing in conversation, code, and tests.",
  },
  {
    title: "Entities vs Value Objects",
    body: "An Entity has a distinct identity that persists over time (an Order with an id). A Value Object is defined only by its attributes and is immutable (Money, an Address, a DateRange) — two are equal if their values match. Modeling values as immutable value objects eliminates a whole class of bugs.",
  },
  {
    title: "Aggregates & the Root",
    body: "An Aggregate is a cluster of related objects treated as one unit for changes, with a single Aggregate Root as the only entry point. All modifications go through the root, which enforces the aggregate's invariants — so the cluster is always in a consistent state and a transaction never spans two aggregates.",
  },
  {
    title: "Bounded Contexts & Domain Events",
    body: "Large domains are split into Bounded Contexts — explicit boundaries within which a model and its language are consistent ('Customer' means something different in Sales vs Support). Contexts communicate through well-defined contracts and Domain Events (OrderConfirmed), keeping each model clean and decoupled.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Ubiquitous Language", definition: "A shared vocabulary used by developers and domain experts alike — and reflected directly in the code's names.", icon: "🗣️" },
  { term: "Entity", definition: "An object with a persistent identity that's tracked over time, independent of its attribute values.", icon: "🆔" },
  { term: "Value Object", definition: "An immutable object defined solely by its attributes (Money, Address). Equality is by value, not identity.", icon: "💠" },
  { term: "Aggregate Root", definition: "The single entry point to an aggregate. All changes go through it so invariants and consistency are enforced.", icon: "◆" },
  { term: "Bounded Context", definition: "An explicit boundary within which a domain model and its language are unambiguous and self-consistent.", icon: "🗺️" },
  { term: "Domain Event", definition: "A record that something meaningful happened in the domain (OrderConfirmed), used to react and integrate.", icon: "⚡" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Order That Could Reach Invalid States",
    scenario: "Services across the app load OrderLine rows directly and mutate quantities, totals, and status independently. Occasionally an order ends up confirmed but with a total that doesn't match its lines, or with a negative quantity.",
    problem: "Without an aggregate boundary, many code paths can change pieces of an order independently, and no single place enforces the rules. Invariants are violated because consistency was never owned by one object.",
    solution: "Make Order an aggregate root: OrderLines are internal, mutated only via Order methods (addLine, changeQty, confirm) that enforce every invariant in one place. Repositories load and save the whole aggregate as a unit, so it's never persisted in an inconsistent state.",
    takeaway: "Aggregates draw a consistency boundary. Funnel all changes through the root so invariants live in exactly one place — invalid states become unrepresentable rather than something every caller must remember to check.",
  },
  {
    title: "When 'Customer' Means Three Different Things",
    scenario: "A growing system has one giant Customer class shared by sales, billing, and support. It has 60 fields, every team keeps adding to it, and a change for billing keeps breaking support.",
    problem: "A single model was forced to serve contexts with genuinely different needs and language. The shared 'God model' is highly coupled, and the same word ('customer') means different things to different teams, causing constant friction.",
    solution: "Split into bounded contexts: a lean Customer in Sales (leads, opportunities), an Account in Billing (invoices, payment terms), and a Contact in Support (tickets). Each context owns its model; they integrate via IDs and domain events rather than a shared class.",
    takeaway: "Don't force one model to mean everything. Bounded contexts let each part of the business have a model in its own language, decoupling teams and ending the tug-of-war over a shared God object.",
  },
];

export default function DddPage() {
  return (
    <MotionFade>
      <Section
        title="Domain-Driven Design (DDD)"
        subtitle="Modeling complex business domains in code — entities vs value objects, aggregates that enforce invariants through a root, bounded contexts, and a ubiquitous language."
      >
        <DddVisualizer />
        <ConceptExplainer
          overview="Domain-Driven Design tackles complex software by putting the business domain — not the database or framework — at the heart of the model. Its tactical building blocks (entities, value objects, aggregates, domain events) keep the model consistent and expressive, while its strategic patterns (bounded contexts, ubiquitous language) keep large systems and teams aligned around how the business actually works."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "An aggregate root", code: CODE_EXAMPLE }}
          whyItMatters="DDD is the go-to approach for complex business software and pairs naturally with Clean Architecture, CQRS, and microservices (bounded contexts often map to service boundaries). Understanding aggregates and consistency boundaries is essential for both interview design questions and for building domains where the rules don't quietly rot into spaghetti."
          pitfalls={[
            "Applying full DDD to a simple CRUD app — the tactical ceremony adds cost with little benefit there.",
            "Anemic domain models: entities with only getters/setters and all logic in services — DDD in name only.",
            "Aggregates that are too large (a whole graph) causing contention, or too small to enforce real invariants.",
            "Spanning a transaction across multiple aggregates instead of using eventual consistency between them.",
            "Skipping the ubiquitous language — code names drift from the business and conversations get lost in translation.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
