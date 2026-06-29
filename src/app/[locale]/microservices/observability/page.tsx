"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const ObservabilityVisualizer = dynamic(() => import("./ObservabilityVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// OpenTelemetry: propagate context so spans link into ONE distributed trace.
const tracer = trace.getTracer("orders-service");

app.post("/orders", async (req, res) => {
  // a child span continues the trace started upstream (trace_id flows in headers)
  await tracer.startActiveSpan("place-order", async (span) => {
    span.setAttribute("order.items", req.body.items.length);

    // structured log carrying the SAME trace_id → logs & traces correlate
    log.info({ trace_id: span.spanContext().traceId, msg: "placing order" });

    await inventory.reserve(req.body);   // these calls become child spans,
    await payments.charge(req.body);     // each timed, all under one trace

    span.end();
  });
});

// W3C traceparent header carries context across every service hop:
//   traceparent: 00-<trace_id>-<span_id>-01`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "The Three Pillars",
    body: "Observability is the ability to understand a system's internal state from its outputs. It rests on three pillars: metrics (aggregated numbers — request rate, error rate, latency), logs (discrete, ideally structured events), and traces (the path of a single request across services). Together they answer 'is it healthy?', 'what happened?', and 'where?'.",
  },
  {
    title: "Monitoring vs Observability",
    body: "Monitoring watches known failure modes with predefined dashboards and alerts ('CPU > 80%'). Observability lets you ask new questions about unanticipated problems after the fact. In distributed systems where failures are emergent and novel, you need observability, not just monitoring.",
  },
  {
    title: "Distributed Tracing",
    body: "A single user request can touch a dozen services, so a per-service log is useless on its own. Tracing propagates a trace_id (and span context) through every hop; each service records a span with timing and metadata. Assembled, they form a waterfall that shows exactly where time was spent and which service failed.",
  },
  {
    title: "Correlation & Standards",
    body: "The glue is correlation: structured logs tagged with the same trace_id let you pivot from a slow trace straight to the relevant logs. OpenTelemetry standardizes how traces, metrics, and logs are generated and propagated (the W3C traceparent header), feeding tools like Prometheus, Grafana, Jaeger, and Tempo.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Metrics", definition: "Aggregated numeric time series (rate, errors, latency). Cheap, great for dashboards and alerting on trends.", icon: "📊" },
  { term: "Logs", definition: "Discrete event records. Most useful when structured (JSON) and tagged with a trace/correlation id.", icon: "📝" },
  { term: "Traces & Spans", definition: "A trace is one request's journey; a span is one operation within it, with timing and parent/child links.", icon: "🕸️" },
  { term: "Correlation ID", definition: "A trace_id propagated through every service so logs, metrics, and spans for one request tie together.", icon: "🔗" },
  { term: "OpenTelemetry", definition: "The vendor-neutral standard for generating and propagating telemetry across languages and tools.", icon: "🔭" },
  { term: "RED / USE", definition: "Metric playbooks: RED (Rate, Errors, Duration) for services; USE (Utilization, Saturation, Errors) for resources.", icon: "🚦" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Mystery Latency Spike",
    scenario: "Users report the checkout page is intermittently slow. The checkout service's own logs look fine, but p99 latency is terrible. With 8 services involved, nobody can tell which one is responsible.",
    problem: "Each service only sees its own slice. Without a way to follow a single slow request across services, the team is reduced to guessing and grepping logs in eight places with no common thread.",
    solution: "With distributed tracing, they open a slow trace and see the waterfall: the inventory service's span dominates the request. Drilling in (and pivoting to logs by trace_id) reveals a missing database index. The bottleneck is found in minutes, not days.",
    takeaway: "Distributed tracing pinpoints where time goes across services. Metrics tell you something is slow; a trace waterfall tells you exactly which span is the culprit — indispensable for debugging microservices.",
  },
  {
    title: "Alert Fatigue and Unstructured Logs",
    scenario: "An on-call engineer gets paged at 2 AM for 'high error rate' but has only plain-text logs scattered across services and no way to correlate them to the specific failing requests. They burn an hour just gathering context.",
    problem: "Logs were unstructured free text with no trace_id, alerts fired on raw counts without context, and there was no link between an alert, the failing requests, and the relevant logs. Every incident started from zero.",
    solution: "Adopt structured (JSON) logging with a trace_id on every line, alert on RED metrics (error rate/latency) tied to dashboards, and wire traces↔logs↔metrics together. Now an alert links to the affected traces, which link to exactly the relevant logs — context arrives instantly.",
    takeaway: "Observability is only useful if the signals connect. Structured logs with correlation IDs, meaningful metric-based alerts, and trace linkage turn a 2 AM scramble into a guided, fast investigation.",
  },
];

export default function ObservabilityPage() {
  return (
    <MotionFade>
      <Section
        title="Observability"
        subtitle="Understanding a distributed system from the outside — metrics, logs, and traces; distributed tracing with correlation IDs; and the OpenTelemetry standard tying it all together."
      >
        <ObservabilityVisualizer />
        <ConceptExplainer
          overview="Observability is your ability to understand what a system is doing — and why — from the telemetry it emits. Its three pillars are metrics (aggregate health), logs (discrete events), and traces (a request's path across services). In microservices, where one request fans out across many services, distributed tracing with a propagated correlation ID is what makes debugging tractable."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "OpenTelemetry tracing + correlated logs", code: CODE_EXAMPLE }}
          whyItMatters="You can't operate or debug a distributed system you can't see into. Observability is core to SRE and on-call work and increasingly expected in interviews. Understanding the three pillars, distributed tracing, and correlation IDs is the difference between resolving an incident in minutes and grepping logs across a dozen services for hours."
          pitfalls={[
            "Unstructured logs with no trace/correlation ID — impossible to follow one request across services.",
            "Logging everything at full volume — cost explodes and signal drowns in noise (no sampling strategy).",
            "Alerting on raw resource metrics instead of user-facing symptoms (RED) — alert fatigue and missed real issues.",
            "Metrics without traces — you learn something is slow but not where, leaving you guessing.",
            "Not propagating trace context across async/message boundaries, breaking the trace at the queue.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
