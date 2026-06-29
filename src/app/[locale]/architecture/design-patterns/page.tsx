"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const DesignPatternsVisualizer = dynamic(() => import("./DesignPatternsVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// STRATEGY — swap an algorithm behind one interface.
interface ShippingStrategy { cost(weight: number): number; }
class Express implements ShippingStrategy { cost(w) { return 15 + w; } }
class Drone   implements ShippingStrategy { cost(w) { return 40 + w * 2; } }
checkout.setStrategy(new Drone());      // chosen at runtime
checkout.total();                       // uses whatever strategy is set

// FACTORY — centralize creation; callers don't 'new' concrete types.
class ExporterFactory {
  static create(kind: string): Exporter {
    switch (kind) {
      case "pdf":  return new PdfExporter();
      case "csv":  return new CsvExporter();
      default:     throw new Error("unknown format");
    }
  }
}

// OBSERVER — one subject notifies many subscribers on change.
class StockPrice {
  private observers: Observer[] = [];
  subscribe(o: Observer) { this.observers.push(o); }
  set(price: number) { this.observers.forEach(o => o.update(price)); }
}`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Strategy — Interchangeable Algorithms",
    body: "Define a family of algorithms behind a common interface and make them swappable at runtime. The context holds a reference to a strategy and delegates to it, never knowing which concrete one it has. Adding a new algorithm is a new class — no edits to the context. It's the object-oriented replacement for a behavioral switch statement.",
  },
  {
    title: "Factory — Centralized Creation",
    body: "A factory encapsulates the decision of which concrete class to instantiate. Callers ask for what they want (by type or parameters) and receive an object that satisfies an interface, without coupling themselves to concrete constructors. This isolates creation logic and makes it easy to add or vary the products.",
  },
  {
    title: "Observer — Publish/Subscribe",
    body: "A subject maintains a list of observers and notifies them whenever its state changes. Observers subscribe and unsubscribe dynamically and react independently. It models one-to-many dependencies with loose coupling — the subject doesn't know what its observers do, only that they implement update().",
  },
  {
    title: "The Common Thread",
    body: "All three (and most GoF patterns) rest on the same principle: program to an interface, not an implementation. By depending on abstractions, you let concrete types vary without changing the code that uses them — the practical embodiment of polymorphism and the Open/Closed principle.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Strategy", definition: "Encapsulate interchangeable algorithms behind an interface and select one at runtime. Replaces behavioral switches.", icon: "♟️" },
  { term: "Factory", definition: "Centralize and abstract object creation so callers depend on an interface, not concrete constructors.", icon: "🏭" },
  { term: "Observer", definition: "A subject notifies a dynamic list of subscribers on state change — one-to-many, loosely coupled.", icon: "📡" },
  { term: "Program to an Interface", definition: "Depend on abstractions so implementations can vary without touching client code. The core GoF principle.", icon: "🔌" },
  { term: "Behavioral vs Creational", definition: "Strategy/Observer are behavioral (how objects interact); Factory is creational (how objects are made).", icon: "🗂️" },
  { term: "Composition over Inheritance", definition: "These patterns inject collaborators rather than subclass — favoring flexible composition.", icon: "🧱" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Pricing Engine Full of If-Else",
    scenario: "A checkout calculates discounts with a sprawling if/else over customer tier, promo code, season, and region. Every new promotion edits this method, and bugs in one branch break unrelated pricing.",
    problem: "All pricing variations live in one growing conditional — a maintenance nightmare and an Open/Closed violation. Testing one rule means navigating the whole tangle.",
    solution: "Apply Strategy: each pricing rule becomes a DiscountStrategy implementing calculate(cart). The engine composes the applicable strategies at runtime. New promotions are new classes, independently testable, with no edits to existing rules.",
    takeaway: "When behavior varies along an axis and keeps growing, Strategy turns a fragile conditional into a set of small, swappable, testable classes — and makes the engine closed for modification.",
  },
  {
    title: "Reacting to an Event Without Coupling",
    scenario: "When an order is placed, the system must update inventory, send a confirmation email, notify analytics, and award loyalty points. Cramming all of that into placeOrder() couples it to four subsystems.",
    problem: "Direct calls make the order code depend on every subsystem, so it can't change or be tested in isolation, and adding a fifth reaction means editing core order logic again.",
    solution: "Use Observer (in-process pub/sub / domain events): placeOrder() publishes an OrderPlaced event; inventory, email, analytics, and loyalty each subscribe and react independently. The order code knows nothing about them, and new reactions just subscribe.",
    takeaway: "Observer decouples 'something happened' from 'who cares'. The subject broadcasts; subscribers react on their own — letting you add or remove reactions without touching the source of the event.",
  },
];

export default function DesignPatternsPage() {
  return (
    <MotionFade>
      <Section
        title="Strategy, Factory & Observer"
        subtitle="The Gang of Four patterns you actually reach for daily — swapping algorithms, abstracting creation, and broadcasting change, all built on programming to an interface."
      >
        <DesignPatternsVisualizer />
        <ConceptExplainer
          overview="Design patterns are named, reusable solutions to recurring design problems. Three of the most useful in everyday code are Strategy (interchangeable algorithms), Factory (abstracted object creation), and Observer (one-to-many change notification). They all share one foundation — depend on interfaces, not implementations — which is what makes code extensible and loosely coupled."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Strategy, Factory & Observer", code: CODE_EXAMPLE }}
          whyItMatters="GoF patterns are a shared vocabulary among developers and a constant interview topic — saying 'use a strategy here' communicates a whole design instantly. More importantly, recognizing when a problem fits a known pattern (and when it doesn't) lets you write extensible code on purpose rather than rediscovering these solutions the hard way."
          pitfalls={[
            "Pattern obsession — forcing patterns where a simple function or conditional would do (over-engineering).",
            "Turning every class into a factory/strategy 'just in case', adding indirection with no real variation.",
            "Observer memory leaks: subscribers that never unsubscribe keep the subject (and themselves) alive.",
            "Strategy classes that share so much state they should have been one parameterized method.",
            "Confusing the patterns' intent — e.g. using a Factory when you really need Dependency Injection.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
