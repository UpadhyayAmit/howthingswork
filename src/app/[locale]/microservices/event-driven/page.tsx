"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const EventDrivenVisualizer = dynamic(() => import("./EventDrivenVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// ❌ Dual write: two systems, no atomicity — a crash loses the event.
await db.orders.insert(order);          // committed
await bus.publish("OrderPlaced", order); // 💥 crash here → event lost forever

// ✅ Transactional Outbox: write data + event in ONE local transaction.
await db.transaction(async (tx) => {
  await tx.orders.insert(order);
  await tx.outbox.insert({ type: "OrderPlaced", payload: order }); // same tx
});  // both commit together — or neither does

// A separate relay polls the outbox and publishes reliably (at-least-once):
async function relay() {
  for (const row of await db.outbox.findUnsent()) {
    await bus.publish(row.type, row.payload);
    await db.outbox.markSent(row.id);
  }
}

// Consumers must be IDEMPOTENT — at-least-once means an event may arrive twice:
bus.subscribe("OrderPlaced", async (e) => {
  if (await alreadyProcessed(e.id)) return;   // dedupe on event id
  await sendConfirmationEmail(e.payload);
});`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "React to Events, Don't Call",
    body: "In event-driven architecture, a service announces that something happened ('OrderPlaced') by publishing an event to a bus, rather than calling other services directly. Interested services subscribe and react on their own. The producer doesn't know or care who consumes — extreme decoupling.",
  },
  {
    title: "Fan-out & Extensibility",
    body: "One event can trigger many independent reactions: email, analytics, shipping, loyalty. Adding a new reaction means adding a new subscriber — the producer never changes. This makes the system open to extension and keeps each consumer focused on its own concern.",
  },
  {
    title: "The Dual-Write Problem",
    body: "A service usually must both update its database AND publish an event. These are two separate systems, so there's no atomicity: a crash after the DB commit but before publishing loses the event, leaving the rest of the system unaware — silent inconsistency that's hard to detect.",
  },
  {
    title: "Transactional Outbox + Idempotency",
    body: "The fix: write the event into an 'outbox' table inside the same database transaction as the business change. A relay process then reads the outbox and publishes reliably, retrying until it succeeds. Because delivery is at-least-once, consumers must be idempotent — dedupe on the event id so a redelivery is a harmless no-op.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Event", definition: "An immutable fact that something happened ('OrderPlaced'). Producers emit; consumers react.", icon: "⚡" },
  { term: "Event Bus / Broker", definition: "The infrastructure (Kafka, RabbitMQ, Service Bus) that routes events from producers to subscribers.", icon: "🔌" },
  { term: "Fan-out", definition: "One event delivered to many independent subscribers, each handling its own concern.", icon: "📡" },
  { term: "Dual-Write Problem", definition: "Updating a DB and publishing an event aren't atomic; a crash between them loses the event or data.", icon: "✂️" },
  { term: "Transactional Outbox", definition: "Persist the event in the same DB transaction as the data, then a relay publishes it reliably.", icon: "📤" },
  { term: "Idempotency", definition: "Designing consumers so processing the same event twice has the same effect as once (dedupe on id).", icon: "♻️" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Adding Features Without Touching Checkout",
    scenario: "Every time the business wants a new post-order action — a loyalty point, a partner webhook, a fraud check — engineers have to modify and redeploy the already-risky checkout service, slowing delivery and increasing risk.",
    problem: "Checkout was directly calling each downstream concern, so it was tightly coupled to all of them. New requirements meant editing critical payment code, and a failing downstream call could break checkout itself.",
    solution: "Make checkout publish a single OrderPlaced event. Loyalty, partner-webhook, fraud, and analytics each become independent subscribers. New behavior is a new subscriber — checkout never changes, and a slow or failing subscriber can't break order placement.",
    takeaway: "Event-driven fan-out makes a system open for extension: emit events and let new consumers subscribe. Core flows stay stable and decoupled while the business adds reactions freely.",
  },
  {
    title: "The Silently Lost Event",
    scenario: "Occasionally an order is created but no confirmation email is sent and analytics never records it. Logs show the order committed fine, but downstream services have no record of it.",
    problem: "The service committed the order to its database and then published the event as a separate step. Rare crashes (or broker hiccups) between the two lost the event — the classic dual-write inconsistency, invisible until customers complain.",
    solution: "Adopt the transactional outbox: insert the event into an outbox table within the same transaction as the order. A relay publishes outbox rows and marks them sent, retrying on failure. Consumers dedupe by event id. Now an event is published if and only if the order was saved — no loss, no phantom events.",
    takeaway: "Never rely on a non-atomic DB-write-then-publish. The transactional outbox guarantees the event and the data commit together, and idempotent consumers make the unavoidable redeliveries safe.",
  },
];

export default function EventDrivenPage() {
  return (
    <MotionFade>
      <Section
        title="Event-Driven Architecture"
        subtitle="Decoupling services by reacting to events instead of calling each other — fan-out, eventual consistency, and the transactional outbox + idempotency that make it reliable."
      >
        <EventDrivenVisualizer />
        <ConceptExplainer
          overview="Event-driven architecture has services communicate by emitting and reacting to events rather than calling each other directly. It delivers strong decoupling, easy fan-out, and resilience — but introduces eventual consistency and the dual-write problem. The transactional outbox pattern (plus idempotent consumers) is what makes event publishing reliable in practice."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Outbox pattern + idempotent consumer", code: CODE_EXAMPLE }}
          whyItMatters="Event-driven design underpins most large microservice and streaming systems, and the dual-write/outbox problem is a favorite senior-interview question because so many teams get it wrong. Knowing how to publish events reliably (outbox), handle at-least-once delivery (idempotency), and reason about eventual consistency is essential for building correct distributed systems."
          pitfalls={[
            "The dual-write problem — committing to the DB then publishing as separate steps loses events on a crash.",
            "Non-idempotent consumers — at-least-once delivery means duplicate processing without dedup.",
            "Treating eventual consistency as instant — UIs/queries that expect immediate effects show stale data.",
            "Event schema sprawl with no versioning — old consumers break when an event's shape changes.",
            "Hidden coupling through events (consumers depending on a producer's internal fields) — design events as contracts.",
            "No dead-letter handling or monitoring of consumer lag, so failures and backlogs go unnoticed.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
