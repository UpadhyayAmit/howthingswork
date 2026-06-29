"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const MessageQueueVisualizer = dynamic(() => import("./MessageQueueVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// Producer — fire-and-forget, returns immediately
await queue.send("orders", { orderId: 1234, total: 99.0 });
return res.status(202).json({ status: "accepted" }); // don't block the user

// Consumer — pull, process, then ACK
queue.subscribe("orders", async (msg) => {
  try {
    await chargePayment(msg.body);       // the slow work
    await msg.ack();                     // ✅ remove from queue
  } catch (err) {
    // No ack → broker redelivers later (AT-LEAST-ONCE).
    // So the handler MUST be idempotent:
    await msg.nack({ requeue: msg.deliveryCount < 3 });
    // after N attempts, the broker routes it to the DLQ
  }
});

// Idempotency: dedupe by a key so a redelivery is a no-op
if (await seen(msg.id)) return msg.ack();`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Decouple Producer from Consumer",
    body: "Instead of calling a service directly, the producer drops a message on a queue and moves on. The consumer reads at its own pace. Producer and consumer no longer need to be online at the same time or run at the same speed — the queue absorbs the difference.",
  },
  {
    title: "Buffer Bursts (Load Leveling)",
    body: "When traffic spikes, messages pile up in the queue instead of crashing the consumer. The consumer drains the backlog steadily. This 'load leveling' turns a spiky workload into a smooth one and protects fragile downstream systems.",
  },
  {
    title: "Acknowledge or Redeliver",
    body: "A consumer must ACK a message after successfully processing it. If it crashes or fails before acking, the broker assumes the work didn't happen and redelivers — guaranteeing at-least-once delivery. This is why handlers must be idempotent: the same message may arrive twice.",
  },
  {
    title: "Dead-Letter Queue",
    body: "A 'poison' message that fails every time would loop forever. After a retry limit, the broker routes it to a Dead-Letter Queue — a side channel for failed messages that humans or alerts can inspect — so one bad message never blocks the rest.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Queue vs Pub/Sub", definition: "A queue delivers each message to ONE consumer (work distribution). Pub/sub broadcasts each message to ALL subscribers (fan-out).", icon: "📬" },
  { term: "At-Least-Once", definition: "The default guarantee: every message is delivered, but possibly more than once after a failure. Handlers must be idempotent.", icon: "🔁" },
  { term: "Exactly-Once", definition: "Each message effectively processed once — achieved with idempotency + dedup, not magic. True end-to-end exactly-once is expensive.", icon: "🎯" },
  { term: "Acknowledgement", definition: "The consumer's signal that a message was handled. No ack → the broker redelivers it.", icon: "✅" },
  { term: "Dead-Letter Queue", definition: "Where messages go after exhausting retries, so poison messages don't block the queue and can be inspected.", icon: "☠️" },
  { term: "Backpressure", definition: "When consumers can't keep up, the queue depth grows — a signal to scale consumers or shed load.", icon: "📈" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Slow Checkout That Times Out",
    scenario: "Checkout calls payment, inventory, email, and analytics services synchronously. When the email provider is slow, the whole checkout request hangs and users see timeouts.",
    problem: "Synchronous chaining means the user's request is only as fast as the slowest downstream call, and any one failure fails the whole checkout. Coupling all four services to the request path is fragile.",
    solution: "Persist the order, then publish an 'OrderPlaced' event to a queue and return 202 immediately. Separate consumers handle payment, inventory, email, and analytics asynchronously. A slow email provider now just means a slightly delayed email, not a failed checkout.",
    takeaway: "Queues let you return fast and do the slow, failure-prone work asynchronously. The user's critical path shrinks to 'save + enqueue', and downstream slowness no longer cascades into the request.",
  },
  {
    title: "The Double-Charged Customer",
    scenario: "A payment consumer crashes right after charging the card but before acking the message. The broker redelivers it, and the customer is charged twice.",
    problem: "At-least-once delivery means the same message can be processed more than once. A non-idempotent handler (charge on every delivery) turns a normal redelivery into a real-money bug.",
    solution: "Make the handler idempotent: record a unique idempotency key (e.g. the message/order id) inside the same transaction as the charge. On redelivery, detect the key already exists and skip straight to ack — the charge happens at most once even though delivery is at-least-once.",
    takeaway: "At-least-once delivery is the norm, so idempotency is not optional. Dedup on a stable key and the inevitable redelivery becomes a harmless no-op instead of a duplicate side effect.",
  },
];

export default function MessageQueuesPage() {
  return (
    <MotionFade>
      <Section
        title="Message Queues & Pub/Sub"
        subtitle="How asynchronous messaging decouples services, levels load, and survives failures — acknowledgements, at-least-once delivery, idempotency, and the dead-letter queue."
      >
        <MessageQueueVisualizer />
        <ConceptExplainer
          overview="A message queue is a durable buffer between services. Producers write messages and move on; consumers read them at their own pace. This decoupling smooths traffic spikes, lets services fail and recover independently, and is the backbone of event-driven architecture — but it trades synchronous certainty for at-least-once delivery and eventual consistency."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Producer, consumer & idempotency", code: CODE_EXAMPLE }}
          whyItMatters="Queues (Kafka, RabbitMQ, SQS, Azure Service Bus) are everywhere in distributed systems — they enable async processing, load leveling, retries, and fan-out. Knowing delivery semantics, idempotency, ordering, and DLQs is essential for designing reliable backends and is a staple of system-design interviews."
          pitfalls={[
            "Assuming exactly-once delivery — the default is at-least-once, so non-idempotent handlers cause duplicate side effects.",
            "No dead-letter queue: a single poison message retries forever and blocks the consumer.",
            "Expecting global ordering — most brokers only guarantee order within a partition/key, not across the whole topic.",
            "Ignoring queue depth (backpressure) — a growing backlog is an early warning to scale consumers.",
            "Doing the ack before the work, not after — a crash then silently loses the message.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
