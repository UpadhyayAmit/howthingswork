"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const ApiGatewayVisualizer = dynamic(() => import("./ApiGatewayVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `# Gateway routing + aggregation + cross-cutting concerns (YARP / Ocelot style)
routes:
  - match: { path: /api/orders/{**catch-all} }
    cluster: orders-service          # simple proxy route
    transforms: [ { RequestHeader: X-Forwarded-For } ]

  - match: { path: /api/dashboard }
    # Backend-for-Frontend: ONE client call → many service calls, merged
    aggregate:
      - { service: users,     path: /me }
      - { service: orders,    path: /me/recent }
      - { service: recommend, path: /me/feed }

# Cross-cutting concerns handled ONCE, at the edge:
policies:
  auth:        { type: jwt, issuer: https://id.example.com }   # offloaded
  rateLimit:   { perKey: ip, limit: 100, window: 1m }
  tls:         { terminate: true }                             # offloaded
  cache:       { paths: [/api/products/*], ttl: 60s }`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "A Single Entry Point",
    body: "An API gateway is the one address all clients hit. Instead of clients knowing about dozens of services (their hosts, ports, and protocols), they talk to the gateway, which routes each request to the right backend. Services can move, split, or scale behind it without clients noticing.",
  },
  {
    title: "Request Routing",
    body: "The gateway matches each incoming request (by path, host, header, or method) to a target service and forwards it. This decouples the public API surface from the internal service topology — you can reorganize services freely as long as the gateway's routes stay stable.",
  },
  {
    title: "Aggregation & BFF",
    body: "A single screen often needs data from several services. Rather than making the client fire five calls, the gateway can fan out, gather the responses, and return one merged payload. A Backend-for-Frontend (BFF) takes this further: a tailored gateway per client type (web, mobile) shaping responses to each UI's needs.",
  },
  {
    title: "Offloading Cross-Cutting Concerns",
    body: "Authentication, TLS termination, rate limiting, caching, request logging, and CORS are handled once at the gateway instead of being reimplemented in every service. Services receive already-authenticated, already-validated requests and focus purely on business logic.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "API Gateway", definition: "A single entry point that routes, aggregates, and applies cross-cutting policies in front of many services.", icon: "⬡" },
  { term: "Routing", definition: "Matching requests (path/host/header) to backend services, decoupling the public API from internal topology.", icon: "🧭" },
  { term: "Aggregation", definition: "Fanning one client request out to several services and merging the results into a single response.", icon: "🧬" },
  { term: "Backend-for-Frontend (BFF)", definition: "A dedicated gateway per client type (web/mobile) that shapes responses for that UI's exact needs.", icon: "📱" },
  { term: "Offloading", definition: "Handling auth, TLS, rate limiting, and caching at the edge so services don't each reimplement them.", icon: "📤" },
  { term: "Single Point of Failure", definition: "The gateway is critical infrastructure — run it redundantly and keep it thin to avoid becoming a bottleneck.", icon: "⚠️" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Mobile App Making 12 Calls Per Screen",
    scenario: "A mobile home screen needs profile, recent orders, recommendations, and notifications. The app fires a dozen separate calls to different services over a flaky cellular network — slow to render and battery-draining.",
    problem: "Pushing service composition onto the client means many round trips over high-latency mobile networks, exposes the internal service map to the client, and couples the app to each service's API.",
    solution: "Introduce a Backend-for-Frontend gateway: the app makes one /home call; the BFF fans out to the services in the fast data-center network, merges and trims the data to exactly what the screen needs, and returns a single tailored response.",
    takeaway: "Aggregation at a BFF turns many chatty client round trips into one. Composition happens in the fast internal network, and each client gets a response shaped for its needs — fewer calls, less coupling, faster UIs.",
  },
  {
    title: "Auth Reimplemented (Inconsistently) in Every Service",
    scenario: "Each of 15 services validates JWTs, checks scopes, and enforces rate limits on its own. The implementations drift, one service has a subtle auth bug, and changing the token issuer means editing all 15.",
    problem: "Cross-cutting concerns were duplicated across services, guaranteeing inconsistency and security gaps. Every policy change is a 15-service coordinated deploy, and a single mistake opens a hole.",
    solution: "Centralize authentication, rate limiting, and TLS at the gateway. It validates tokens once and forwards trusted, already-authenticated requests (e.g. with a verified identity header) to services on the internal network. Policy changes happen in one place.",
    takeaway: "Handle cross-cutting concerns at the gateway, not in every service. Centralizing auth, TLS, and rate limiting eliminates drift, closes security gaps, and makes policy changes a single, consistent deploy.",
  },
];

export default function ApiGatewayPage() {
  return (
    <MotionFade>
      <Section
        title="API Gateway Pattern"
        subtitle="The single front door to a microservice system — routing, response aggregation, the Backend-for-Frontend pattern, and offloading auth, TLS, and rate limiting from every service."
      >
        <ApiGatewayVisualizer />
        <ConceptExplainer
          overview="An API gateway sits between clients and your services as a single entry point. It routes requests to the right backend, can aggregate several services into one response (and tailor that per client via BFF), and offloads cross-cutting concerns like authentication, TLS, rate limiting, and caching. The result: clients stay simple, the internal topology stays hidden, and policies live in one place."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Gateway config (routing + aggregation + policies)", code: CODE_EXAMPLE }}
          whyItMatters="The API gateway is a near-universal microservices component (YARP, Ocelot, Kong, NGINX, AWS API Gateway, Azure APIM) and a staple of system-design interviews. It's where you centralize edge concerns and decouple clients from service sprawl — but it's also critical infrastructure, so understanding how to keep it highly available and thin matters as much as knowing what it does."
          pitfalls={[
            "Letting the gateway become a 'god gateway' full of business logic — keep it thin; logic belongs in services.",
            "Forgetting the gateway is a single point of failure — it must be redundant and horizontally scaled.",
            "Aggregation that does sequential service calls instead of parallel fan-out, adding up the latencies.",
            "One bloated gateway trying to serve web, mobile, and partners — separate BFFs serve each better.",
            "Coupling routing config to internal service details so tightly that refactoring services breaks the public API.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
