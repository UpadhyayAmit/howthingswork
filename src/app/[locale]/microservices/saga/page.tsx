"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const SagaVisualizer = dynamic(() => import("./SagaVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// ORCHESTRATION — a central coordinator drives the steps and compensations.
class PlaceOrderSaga {
  async execute(order) {
    const done = [];
    try {
      await payments.reserve(order);   done.push("payment");
      await inventory.reserve(order);  done.push("inventory");
      await shipping.arrange(order);   done.push("shipping");
      return "committed";
    } catch (err) {
      // failure → undo completed steps in REVERSE order
      if (done.includes("inventory")) await inventory.release(order);
      if (done.includes("payment"))   await payments.refund(order);
      return "rolled back";            // eventual consistency, not ACID
    }
  }
}

// CHOREOGRAPHY — no coordinator; services react to each other's events.
// payments  --OrderPaid-->     inventory
// inventory --StockReserved--> shipping
// shipping  --ShipFailed-->    inventory(release) --> payments(refund)`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Why Distributed Transactions Are Hard",
    body: "A single business operation (place an order) often spans multiple services, each with its own database. You can't wrap them in one ACID transaction across service boundaries, and two-phase commit (2PC) is slow, locks resources, and couples services. The saga pattern provides consistency without a distributed transaction.",
  },
  {
    title: "A Sequence of Local Transactions",
    body: "A saga breaks the operation into a series of local transactions, one per service. Each step commits in its own database and then triggers the next. There's no global lock — each service does its part and moves on, so the system stays available.",
  },
  {
    title: "Compensating Transactions",
    body: "If a step fails partway through, there's no automatic rollback — instead the saga runs compensating transactions to semantically undo the already-committed steps, in reverse order (refund the payment, release the inventory). The system reaches a consistent end state through forward steps or compensations.",
  },
  {
    title: "Orchestration vs Choreography",
    body: "Orchestration uses a central coordinator that explicitly tells each service what to do and handles compensation — easy to follow and monitor, but a central component. Choreography has services react to each other's events with no coordinator — loosely coupled, but the overall flow is implicit and harder to trace.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Saga", definition: "A sequence of local transactions across services that achieves consistency without a distributed ACID transaction.", icon: "📿" },
  { term: "Compensating Transaction", definition: "An action that semantically undoes a completed step (refund, release) when a later step fails.", icon: "⟲" },
  { term: "Orchestration", definition: "A central coordinator drives the steps and compensations — explicit, observable, but a focal component.", icon: "🎼" },
  { term: "Choreography", definition: "Services react to each other's events with no coordinator — decoupled, but the flow is implicit.", icon: "💃" },
  { term: "Eventual Consistency", definition: "The system converges to a consistent state through steps or compensations, not instant atomic rollback.", icon: "🔄" },
  { term: "Semantic Rollback", definition: "Undoing the business effect (not a DB rollback) — and noting some actions can't be perfectly undone.", icon: "↩️" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Placing an Order Across Payment, Inventory & Shipping",
    scenario: "Checkout must charge the card (Payments), reserve stock (Inventory), and book a courier (Shipping) — three separate services and databases. If shipping can't be arranged, the charge and stock reservation must not stand.",
    problem: "There's no single transaction spanning the three services, so a failure at shipping would otherwise leave the customer charged and stock wrongly reserved — partial, inconsistent state.",
    solution: "Model it as a saga. Each service commits its local step in order; if shipping fails, the saga runs compensations in reverse — release the inventory, then refund the payment. The order ends either fully placed or fully unwound, with no partial state.",
    takeaway: "When one operation spans multiple services, a saga gives you all-or-nothing semantics through compensating transactions instead of an impossible distributed ACID transaction — accepting eventual consistency along the way.",
  },
  {
    title: "Choosing Orchestration Over Choreography as It Grew",
    scenario: "A saga implemented with pure choreography (services reacting to events) grew to 8 steps. Nobody could answer 'what's the current state of this order?' or trace why a saga got stuck, and circular event chains crept in.",
    problem: "With choreography, the workflow is implicit in scattered event handlers. As steps multiplied, the emergent flow became impossible to reason about, monitor, or debug, and compensation logic was spread everywhere.",
    solution: "Introduce an orchestrator (e.g. a state machine / workflow engine) that owns the saga: it issues each command, tracks the current step, and triggers compensations centrally. The flow becomes explicit, observable, and testable, while services stay simple command handlers.",
    takeaway: "Choreography suits simple, few-step flows with maximum decoupling; orchestration shines as workflows grow complex, giving you one place to see state, handle compensation, and debug. Pick per saga, not globally.",
  },
];

export default function SagaPage() {
  return (
    <MotionFade>
      <Section
        title="Saga Pattern"
        subtitle="Managing transactions that span services without distributed locks — local transactions chained together, compensating transactions for rollback, and orchestration vs choreography."
      >
        <SagaVisualizer />
        <ConceptExplainer
          overview="A saga maintains data consistency across multiple services without a distributed ACID transaction. It runs a sequence of local transactions, one per service; if any step fails, it executes compensating transactions to undo the completed ones. It trades atomic, immediate consistency for availability and eventual consistency — the realistic way to coordinate business operations across service boundaries."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Orchestration vs choreography", code: CODE_EXAMPLE }}
          whyItMatters="Cross-service transactions are unavoidable in microservices, and sagas are the standard answer — making them a frequent senior design-interview topic. Understanding compensations, the orchestration/choreography trade-off, and the reality of eventual consistency is essential for building correct distributed workflows that don't leave money charged for orders that never ship."
          pitfalls={[
            "Forgetting compensations can also fail — they need retries, idempotency, and sometimes manual intervention.",
            "Assuming everything is reversible — some actions (a sent email, a shipped package) can't be perfectly undone.",
            "Pure choreography for complex flows — the implicit, emergent workflow becomes impossible to trace or monitor.",
            "Non-idempotent steps/compensations — at-least-once messaging means they may run more than once.",
            "Ignoring intermediate inconsistency — other reads may see a half-done saga; design the UX for it.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
