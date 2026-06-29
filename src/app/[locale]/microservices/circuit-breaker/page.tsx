"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const ResilienceVisualizer = dynamic(() => import("./ResilienceVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// Polly (.NET) — compose resilience policies into one pipeline.
var pipeline = new ResiliencePipelineBuilder<HttpResponseMessage>()
    // Bulkhead: cap concurrent calls so this dependency can't starve others
    .AddConcurrencyLimiter(permitLimit: 4)
    // Timeout: never wait longer than 2s
    .AddTimeout(TimeSpan.FromSeconds(2))
    // Retry transient failures with exponential backoff + jitter
    .AddRetry(new RetryStrategyOptions<HttpResponseMessage> {
        MaxRetryAttempts = 3,
        BackoffType = DelayBackoffType.Exponential,
        UseJitter = true,
    })
    // Circuit breaker: trip after 50% failures, then fast-fail for 30s
    .AddCircuitBreaker(new CircuitBreakerStrategyOptions<HttpResponseMessage> {
        FailureRatio = 0.5, SamplingDuration = TimeSpan.FromSeconds(10),
        BreakDuration = TimeSpan.FromSeconds(30),
    })
    // Fallback: degrade gracefully instead of throwing
    .AddFallback(new FallbackStrategyOptions<HttpResponseMessage> {
        FallbackAction = _ => Outcome.FromResultAsValueTask(CachedRecommendations()),
    })
    .Build();

var result = await pipeline.ExecuteAsync(ct => recommendClient.GetAsync(ct));`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Timeouts Bound the Wait",
    body: "Every inter-service call needs a timeout. Without one, a slow dependency holds your request threads hostage indefinitely, and the pressure backs up until your own service falls over. A tight timeout converts 'hangs forever' into a fast, handleable failure.",
  },
  {
    title: "Retries Handle Transient Failures",
    body: "Many failures are momentary — a brief network blip or a node restarting. Retrying often succeeds. But retries must use exponential backoff with jitter; retrying immediately and in lockstep across all callers creates a 'retry storm' that hammers an already-struggling service.",
  },
  {
    title: "Circuit Breaker Stops the Cascade",
    body: "When a dependency keeps failing, the circuit breaker trips OPEN and fast-fails further calls without even trying — sparing the sick service and freeing your resources. After a cooldown it goes HALF-OPEN to probe recovery, then CLOSES when healthy. This is what prevents one failure from cascading across services.",
  },
  {
    title: "Bulkheads & Fallbacks",
    body: "A bulkhead isolates each dependency in its own resource pool (threads/connections), so one overloaded dependency can't exhaust the capacity needed for the others — like watertight compartments in a ship. And a fallback provides a graceful degraded response (cached or default data) when all else fails, so the user sees less, not an error.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Circuit Breaker", definition: "Trips OPEN after repeated failures to fast-fail and protect a struggling dependency, then probes (HALF-OPEN) to recover.", icon: "🔌" },
  { term: "Timeout", definition: "An upper bound on how long to wait for a call, so a slow dependency can't tie up resources indefinitely.", icon: "⏱️" },
  { term: "Retry + Backoff", definition: "Re-attempting transient failures with increasing, jittered delays to avoid synchronized retry storms.", icon: "🔁" },
  { term: "Bulkhead", definition: "Isolating each dependency in its own resource pool so one failure can't starve the rest.", icon: "🚢" },
  { term: "Fallback", definition: "A degraded but valid response (cached/default) returned when the real call can't succeed.", icon: "🪂" },
  { term: "Polly / Resilience4j", definition: "Libraries that compose these policies into a single pipeline so you don't hand-roll resilience.", icon: "🧰" },
];

const USE_CASES: UseCase[] = [
  {
    title: "One Slow Dependency Takes Down the Whole Service",
    scenario: "A product page calls a recommendation service. When recommendations slow to a crawl, every product-page request blocks waiting on it, the request thread pool fills, and the entire product service stops responding — even for requests that don't need recommendations.",
    problem: "Without a timeout and bulkhead, a single non-critical, slow dependency consumed all shared request threads. There was no isolation and no fast-fail, so localized slowness became a full outage.",
    solution: "Wrap the recommendation call in a bulkhead (isolated thread pool), a tight timeout, a circuit breaker, and a fallback to cached/popular items. When recommendations degrade, the breaker opens, the page instantly falls back, and unrelated requests keep flowing.",
    takeaway: "Isolate and time-bound every dependency, especially non-critical ones. Bulkhead + timeout + breaker + fallback turns 'the whole service is down' into 'one widget shows generic data'.",
  },
  {
    title: "Retries Amplified an Outage",
    scenario: "A downstream service had a brief hiccup. Every caller immediately retried three times in lockstep, tripling the load on the recovering service and knocking it back down — repeatedly.",
    problem: "Naive immediate retries (no backoff, no jitter, no breaker) turned a 2-second blip into a sustained outage. The retries became a self-inflicted DDoS just as the dependency tried to recover.",
    solution: "Add exponential backoff with jitter so retries spread out, cap attempts, and put a circuit breaker in front so callers stop retrying entirely once failures accumulate — giving the dependency breathing room to recover before traffic resumes.",
    takeaway: "Retries without backoff, jitter, and a circuit breaker make outages worse. Combine them so a struggling dependency can actually recover instead of being repeatedly re-overwhelmed.",
  },
];

export default function CircuitBreakerPage() {
  return (
    <MotionFade>
      <Section
        title="Circuit Breaker & Resilience"
        subtitle="Keeping a distributed system up when dependencies fail — composing timeouts, retries with backoff, circuit breakers, bulkheads, and fallbacks into one resilience pipeline (Polly-style)."
      >
        <ResilienceVisualizer />
        <ConceptExplainer
          overview="In microservices, the network is unreliable and dependencies fail constantly, so resilience is built from layered policies rather than a single mechanism. Timeouts bound waits, retries absorb transient blips, circuit breakers stop cascades, bulkheads isolate resources, and fallbacks degrade gracefully. Libraries like Polly and Resilience4j let you compose these into one pipeline around every remote call."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Polly resilience pipeline", code: CODE_EXAMPLE }}
          whyItMatters="Cascading failures and retry storms cause the worst distributed-systems outages, and the patterns that prevent them — circuit breakers, bulkheads, backoff, fallbacks — are core SRE practice and senior-interview staples. In microservices, where every call can fail, layering these policies is the difference between graceful degradation and a system-wide collapse."
          pitfalls={[
            "No timeouts — a slow dependency exhausts your thread pool and takes the service down.",
            "Retries without backoff/jitter or a breaker — synchronized retries become a self-inflicted DDoS.",
            "Retrying non-idempotent operations — duplicates real side effects (double charges, double sends).",
            "A circuit breaker with no fallback — it opens, but users still get errors.",
            "Sharing one resource pool across all dependencies (no bulkhead), so one failure starves everything.",
            "Tuning breaker thresholds blindly — too sensitive trips on noise, too lax never protects.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
