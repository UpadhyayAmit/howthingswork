"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const CommunicationVisualizer = dynamic(() => import("./CommunicationVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// SYNC — REST: simple, blocking, both services must be up
const res = await fetch(\`\${ORDERS}/orders/42\`);   // caller blocks here
const order = await res.json();

// SYNC — gRPC: contract-first, binary, fast, supports streaming
service OrderService {              // orders.proto
  rpc GetOrder(GetOrderRequest) returns (Order);
  rpc WatchOrders(Empty) returns (stream Order);   // server streaming
}
const order = await client.getOrder({ id: 42 });   // generated, typed stub

// ASYNC — messaging: fire-and-forget, decoupled, resilient
await bus.publish("OrderPlaced", { orderId: 42 }); // returns immediately
// ...elsewhere, independently, possibly minutes later:
bus.subscribe("OrderPlaced", async (e) => { await ship(e.orderId); });`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Synchronous: Request/Response",
    body: "The caller sends a request and blocks until the response arrives. REST over HTTP/JSON is the universal default — simple, debuggable, broadly compatible. gRPC uses HTTP/2 and binary Protobuf for compact, low-latency, strongly-typed calls (with streaming). Both require the callee to be available right now.",
  },
  {
    title: "Asynchronous: Messaging",
    body: "The sender publishes a message or event to a broker and returns immediately, without waiting for the receiver. The receiver processes it whenever it can. Sender and receiver are decoupled in time — either can be down, restart, or run at a different speed without breaking the other.",
  },
  {
    title: "The Coupling Trade-off",
    body: "Synchronous calls create temporal coupling: a chain of services must all be up and fast, so one slow or failed service can cascade into the whole request. Async messaging removes that coupling and adds resilience and load leveling — but introduces eventual consistency, since the work happens later and the sender doesn't get an immediate result.",
  },
  {
    title: "Choosing Per Interaction",
    body: "It's not one global choice. Use synchronous calls when the caller genuinely needs an answer to proceed (a query, a validation). Use asynchronous events for notifications, workflows, and anything where 'eventually' is fine. Most mature systems mix both, leaning on async to decouple and sync where an immediate answer is required.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Synchronous", definition: "Request/response where the caller blocks until it gets a reply (REST, gRPC). Simple but temporally coupled.", icon: "⏱️" },
  { term: "Asynchronous", definition: "Fire-and-forget messaging via a broker; sender doesn't wait. Decoupled and resilient, but eventually consistent.", icon: "📨" },
  { term: "REST", definition: "HTTP + JSON, resource-oriented. The universal, human-readable default for service and public APIs.", icon: "🌐" },
  { term: "gRPC", definition: "Contract-first RPC over HTTP/2 with binary Protobuf — compact, fast, typed, supports streaming.", icon: "⚡" },
  { term: "Temporal Coupling", definition: "When services must be up at the same time for an interaction to succeed — a property of sync calls.", icon: "🔗" },
  { term: "Eventual Consistency", definition: "The result of async work — state converges over time rather than being immediately visible.", icon: "🔄" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Synchronous Call Chain That Cascades",
    scenario: "Placing an order calls payment, which calls fraud-check, which calls a partner API — all synchronously. When the partner API slows down, the latency stacks up the whole chain and order placement times out for everyone.",
    problem: "A deep synchronous chain means the slowest, least reliable link determines the success and latency of the entire operation. Temporal coupling turns one degraded dependency into a system-wide failure.",
    solution: "Keep only the truly required check synchronous (e.g. payment authorization) and move the rest to async events: publish 'OrderPlaced' and let fraud-check, partner notification, and fulfillment react independently via messaging. The user's request returns fast; downstream slowness no longer blocks it.",
    takeaway: "Long synchronous chains are fragile — latency and failures compound. Reserve sync calls for what the caller truly needs now, and decouple the rest with async events to contain slowness and failure.",
  },
  {
    title: "Choosing gRPC for Hot Internal Paths",
    scenario: "An internal recommendation service is called thousands of times per second by other services. Using REST/JSON, serialization overhead and HTTP/1.1 connection churn are measurable in latency and CPU.",
    problem: "Verbose JSON and HTTP/1.1 add real cost at high call volumes between services, and the loose contract invites mismatches between client and server payload shapes.",
    solution: "Switch the internal call to gRPC: a shared .proto contract generates strongly-typed clients/servers, Protobuf shrinks payloads, and HTTP/2 multiplexes many calls over one connection. Latency and CPU drop, and the contract is enforced at compile time.",
    takeaway: "For high-volume internal service-to-service calls, gRPC's binary protocol, HTTP/2 multiplexing, and contract-first typing beat REST. Keep REST for public, low-volume, or broadly-consumed APIs where simplicity and compatibility win.",
  },
];

export default function CommunicationPage() {
  return (
    <MotionFade>
      <Section
        title="Inter-Service Communication"
        subtitle="How services talk — synchronous REST and gRPC vs asynchronous messaging, the temporal-coupling trade-off, and choosing the right style per interaction."
      >
        <CommunicationVisualizer />
        <ConceptExplainer
          overview="Microservices have to talk to each other, and the style you choose shapes resilience, latency, and coupling. Synchronous calls (REST, gRPC) give an immediate answer but couple services in time. Asynchronous messaging decouples them for resilience and scale at the cost of eventual consistency. The skill is matching the style to each interaction rather than picking one globally."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "REST vs gRPC vs messaging", code: CODE_EXAMPLE }}
          whyItMatters="Communication style is one of the highest-impact decisions in a distributed system — it determines how failures propagate and how the system scales. It's a constant interview theme (REST vs gRPC vs queues, sync vs async) and a frequent source of real production fragility when teams default to deep synchronous chains."
          pitfalls={[
            "Building deep synchronous call chains, where one slow service times out the whole request.",
            "Reaching for async messaging when the caller actually needs an immediate, consistent answer.",
            "Ignoring eventual consistency in async flows — UIs that assume instant results show stale data.",
            "Chatty fine-grained calls between services, multiplying network round trips and latency.",
            "No timeouts, retries, or idempotency on inter-service calls, so transient failures become outages or duplicates.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
