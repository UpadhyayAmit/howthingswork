"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const ContractTestVisualizer = dynamic(() => import("./ContractTestVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// CONSUMER side — declare what you depend on; generates a pact file.
provider.given("user 1 exists")
  .uponReceiving("a request for user 1")
  .withRequest({ method: "GET", path: "/users/1" })
  .willRespondWith({
    status: 200,
    body: { id: like(1), name: like("Ada"), email: like("ada@x.com") },
  });                         // → users-consumer.pact.json published to a broker

// PROVIDER side — verify the REAL provider still satisfies every pact.
await new Verifier().verifyProvider({
  provider: "user-service",
  pactBrokerUrl: process.env.PACT_BROKER_URL,   // fetch all consumer pacts
  providerBaseUrl: "http://localhost:5000",     // run them against the real API
});                          // ❌ fails in CI if a field a consumer needs is gone

// 'can-i-deploy' gates a release on contract compatibility:
//   pact-broker can-i-deploy --pacticipant user-service --version $SHA --to prod`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "The Integration Testing Problem",
    body: "When services talk to each other, you need confidence they still agree on the API. Full end-to-end tests that deploy everything together are slow, flaky, and hard to run on every change. Contract testing verifies the agreement between two services in isolation — fast and reliable.",
  },
  {
    title: "Consumer-Driven Contracts",
    body: "The consumer expresses exactly what it needs from the provider (specific endpoints, fields, and shapes) as a contract — a 'pact'. This captures real usage: only the parts the consumer actually relies on are pinned down, so the provider knows precisely what it must not break.",
  },
  {
    title: "Provider Verification",
    body: "The pact is published (e.g. to a Pact Broker), and the provider's CI replays it against the real provider, asserting every expectation still holds. If the provider drops or renames a field a consumer depends on, verification fails in the provider's pipeline — before the change ever ships.",
  },
  {
    title: "Safe Independent Deploys",
    body: "Because each side is tested against the shared contract separately, services can be developed and deployed independently with confidence. Tools like 'can-i-deploy' gate a release on contract compatibility across all consumers, catching breaking API changes without spinning up the whole system.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Contract / Pact", definition: "A machine-readable agreement of the requests and responses a consumer relies on from a provider.", icon: "📜" },
  { term: "Consumer-Driven", definition: "Consumers define what they need; the contract reflects real usage, not the provider's full API.", icon: "🎯" },
  { term: "Provider Verification", definition: "Replaying the consumer's pact against the real provider in CI to confirm it still complies.", icon: "✅" },
  { term: "Pact Broker", definition: "A shared registry that stores pacts and verification results between consumer and provider pipelines.", icon: "🗄️" },
  { term: "can-i-deploy", definition: "A gate that blocks a release unless it's contract-compatible with everything already in the target env.", icon: "🚦" },
  { term: "Schema Validation", definition: "A lighter relative — validating responses against a shared schema (e.g. OpenAPI) rather than per-consumer pacts.", icon: "📐" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Field Rename That Broke Three Apps",
    scenario: "A backend team renamed a JSON field (email → contact) in the user-service, considering it a minor change. It silently broke a web app, a mobile app, and a reporting job that all read user.email — discovered only after deploy.",
    problem: "There was no automated check that consumers still got what they depend on. The provider had no visibility into how its API was actually used, so a 'small' change shipped as a breaking one.",
    solution: "Introduce consumer-driven contract tests: each consumer publishes a pact of the fields it needs. The provider's CI verifies all pacts on every change, so renaming a field a consumer relies on fails the build immediately — and can-i-deploy blocks the release until it's compatible.",
    takeaway: "Contract tests make hidden consumer dependencies explicit and enforce them in CI. Breaking API changes are caught in the provider's pipeline, not in production after the fact.",
  },
  {
    title: "Replacing a Slow, Flaky E2E Gate",
    scenario: "A team gated every deploy on a giant end-to-end suite that spun up all services. It took 40 minutes, was frequently flaky, and still missed contract mismatches because it only exercised a few happy paths.",
    problem: "Heavyweight E2E tests are slow, brittle, and expensive to maintain, yet provide weak guarantees about service-to-service compatibility. They became a bottleneck that eroded trust without truly preventing integration breakage.",
    solution: "Move API-compatibility checks to fast, deterministic contract tests run independently on each side, keeping only a thin layer of true end-to-end smoke tests. Compatibility is now verified in minutes per service, and breaking changes are caught precisely where they're introduced.",
    takeaway: "Contract tests give most of the integration confidence of E2E tests at a fraction of the cost and flakiness. Verify agreements per service-pair, and reserve full E2E for a few critical smoke paths.",
  },
];

export default function ContractTestingPage() {
  return (
    <MotionFade>
      <Section
        title="API & Contract Testing"
        subtitle="Verifying that services agree on their API without deploying them together — consumer-driven contracts (Pact), provider verification in CI, and gating deploys on compatibility."
      >
        <ContractTestVisualizer />
        <ConceptExplainer
          overview="Contract testing verifies the agreement between two services — what requests a consumer makes and what responses it depends on — without running both together. With consumer-driven contracts (Pact), each consumer publishes a contract of its needs, and the provider's CI verifies it still complies. This catches breaking API changes early and lets services deploy independently with confidence."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Pact: consumer + provider verification", code: CODE_EXAMPLE }}
          whyItMatters="In microservices, breaking API changes between services are a top cause of integration failures, and full E2E suites are too slow and flaky to catch them reliably. Contract testing is the standard, efficient answer — making it valuable knowledge for backend and platform roles and a recurring topic in microservices design discussions."
          pitfalls={[
            "Confusing contract tests with full E2E — contracts verify the agreement, not end-to-end behavior.",
            "Provider-defined contracts that pin the whole API rather than what consumers actually use, causing brittle, noisy tests.",
            "Not running provider verification in CI (or not publishing results), so contracts drift from reality.",
            "Skipping a deploy gate (can-i-deploy), letting an incompatible service ship despite a failing contract.",
            "Over-specifying exact values instead of matchers (types/shapes), making contracts fragile to harmless data changes.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
