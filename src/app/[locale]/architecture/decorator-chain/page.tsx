"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const DecoratorVisualizer = dynamic(() => import("./DecoratorVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// Decorator: wrap an object in another with the SAME interface.
interface DataService { fetch(id: number): Promise<Data>; }

class CoreDataService implements DataService {
  async fetch(id) { return db.query(id); }          // the real work
}

class LoggingDecorator implements DataService {
  constructor(private inner: DataService) {}        // wraps another DataService
  async fetch(id) {
    console.log("→", id);
    const r = await this.inner.fetch(id);           // delegate inward
    console.log("←", id);
    return r;
  }
}

class CachingDecorator implements DataService {
  private cache = new Map<number, Data>();
  constructor(private inner: DataService) {}
  async fetch(id) {
    if (this.cache.has(id)) return this.cache.get(id)!;   // short-circuit
    const r = await this.inner.fetch(id);
    this.cache.set(id, r);
    return r;
  }
}

// Compose like an onion — order matters:
const service = new LoggingDecorator(new CachingDecorator(new CoreDataService()));`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Wrap, Don't Subclass",
    body: "The Decorator pattern adds behavior to an object by wrapping it in another object that shares the same interface. Because the wrapper implements the interface too, callers can't tell the difference — they just see a DataService. You add responsibilities dynamically at composition time instead of via a class explosion of subclasses.",
  },
  {
    title: "Delegate Inward",
    body: "Each decorator does a little work (before and/or after), then delegates to the inner object it wraps. Stack several and you get an onion: a call passes inward through each layer to the core, and the result passes back out through each layer — exactly like middleware.",
  },
  {
    title: "Chain of Responsibility",
    body: "A close cousin: a request passes along a chain of handlers, each deciding whether to handle it or pass it on. A handler can short-circuit the chain — e.g. a warm CachingDecorator returns immediately and the core is never reached, or an auth handler rejects before anything else runs.",
  },
  {
    title: "Composable Cross-Cutting Concerns",
    body: "Logging, caching, retry, compression, and authorization each become a single-responsibility decorator. You compose only the ones you need, in the order you need them — order matters (cache-then-log differs from log-then-cache). The core stays oblivious, and concerns don't entangle each other.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Decorator", definition: "An object that wraps another with the same interface, adding behavior before/after delegating inward.", icon: "🎁" },
  { term: "Same Interface", definition: "Decorator and core share an interface, so wrappers are transparent to callers and infinitely stackable.", icon: "🔗" },
  { term: "Chain of Responsibility", definition: "A request flows through a chain of handlers; each can handle, transform, or pass it along — or short-circuit.", icon: "⛓️" },
  { term: "Composition over Inheritance", definition: "Add behavior by combining wrappers at runtime instead of a subclass for every combination.", icon: "🧱" },
  { term: "Order Matters", definition: "The sequence of decorators changes behavior (cache→log vs log→cache). Composition is explicit.", icon: "🔢" },
  { term: "Middleware", definition: "Web middleware pipelines are the decorator/chain pattern applied to HTTP requests.", icon: "🧅" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Subclass Combinatorial Explosion",
    scenario: "A NotificationSender needs optional encryption, compression, and retry — in any combination. Modeling it with inheritance produces EncryptedSender, CompressedSender, EncryptedCompressedSender, EncryptedCompressedRetrySender… a class for every combination.",
    problem: "Every new optional behavior doubles the number of subclasses needed to cover the combinations. The hierarchy becomes unmanageable, and behaviors can't be added or removed at runtime.",
    solution: "Make each behavior a decorator wrapping a base sender: new RetryDecorator(new CompressionDecorator(new EncryptionDecorator(core))). Compose exactly the behaviors you want, in the order you want, at runtime — three decorators cover all eight combinations.",
    takeaway: "When features combine freely, decorators replace a combinatorial subclass explosion with a handful of composable wrappers. Behavior is assembled at runtime instead of frozen into a class hierarchy.",
  },
  {
    title: "Adding Caching Without Touching the Service",
    scenario: "An expensive third-party API client is used in dozens of places. You want to add caching and retry, but you can't (and shouldn't) modify the client, and editing every call site is error-prone.",
    problem: "Cross-cutting concerns like caching and retry would have to be bolted onto the client or duplicated at every call site, coupling unrelated logic and risking inconsistency.",
    solution: "Wrap the client in CachingDecorator and RetryDecorator that implement the same interface, and inject the decorated instance via DI. Every existing call site transparently gets caching and retry, while the original client and the callers stay completely untouched.",
    takeaway: "Decorators let you layer behavior onto code you can't or shouldn't modify. Wrap the dependency, swap it in at the composition root, and the whole app benefits without a single call-site change.",
  },
];

export default function DecoratorChainPage() {
  return (
    <MotionFade>
      <Section
        title="Decorator & Chain of Responsibility"
        subtitle="Layering behavior by wrapping objects that share an interface — the pattern behind middleware pipelines, composable cross-cutting concerns, and short-circuiting handler chains."
      >
        <DecoratorVisualizer />
        <ConceptExplainer
          overview="The Decorator pattern adds behavior to an object by wrapping it in another object with the same interface, stacking responsibilities like the layers of an onion. The closely related Chain of Responsibility passes a request through a sequence of handlers, each able to act or pass it on. Both favor composition over inheritance and underpin the middleware pipelines you use every day."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Composable decorators", code: CODE_EXAMPLE }}
          whyItMatters="Decorator and Chain of Responsibility are everywhere: ASP.NET/Express middleware, HTTP client handlers (HttpClientFactory's DelegatingHandler), stream wrappers, and DI interceptors are all this pattern. Recognizing it lets you add caching, logging, retry, or auth as clean, composable layers instead of tangling them into core logic — a frequent design-interview and real-world refactoring tool."
          pitfalls={[
            "Wrong decorator order — e.g. logging outside caching logs even cache hits; caching outside auth caches unauthorized results.",
            "Deep wrapper stacks that make debugging hard — a stack trace through ten decorators is painful.",
            "Decorators that change the interface or break the Liskov contract, so they're no longer transparent.",
            "Putting heavy business logic in a decorator instead of cross-cutting concerns — decorators should be thin.",
            "Forgetting a chain handler can short-circuit, leading to surprise when the core never runs (or always does).",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
