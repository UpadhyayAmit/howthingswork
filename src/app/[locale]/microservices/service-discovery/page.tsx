"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const ServiceDiscoveryVisualizer = dynamic(() => import("./ServiceDiscoveryVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// ❌ Hard-coded address — breaks the moment the instance moves or scales
const orders = await http.get("http://10.0.3.7:5001/orders");

// ✅ Discover via the registry, then load-balance across healthy instances
const instances = await registry.lookup("orders-service");   // [:5001, :5002]
const target = loadBalancer.pick(instances);                 // round-robin
const orders = await http.get(\`\${target}/orders\`);

// Each instance registers itself and heartbeats so the registry stays current:
await registry.register({
  service: "orders-service",
  address: \`\${HOST}:\${PORT}\`,
  check: { http: "/health", interval: "5s", deregisterAfter: "30s" },
});

// In Kubernetes this is built in: a Service gives a stable DNS name + virtual IP
//   http://orders-service.default.svc.cluster.local
// and kube-proxy load-balances to the healthy Pods automatically.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "The Problem: Addresses Change",
    body: "In a dynamic system, service instances are constantly created, destroyed, moved, and rescheduled by autoscalers and orchestrators. Their IPs and ports are ephemeral, so hard-coding addresses (or even a static list) breaks immediately. Callers need a way to find current instances at runtime.",
  },
  {
    title: "The Service Registry",
    body: "A registry (Consul, Eureka, etcd, or Kubernetes' built-in) is the live phone book. Each instance registers itself on startup with its address and a health check, and sends heartbeats. Instances that stop heart-beating, or fail their health check, are automatically removed — so the registry always reflects who's actually alive.",
  },
  {
    title: "Server-Side vs Client-Side Discovery",
    body: "Server-side: callers hit a load balancer (or the platform's Service), which queries the registry and forwards the request — clients stay simple. Client-side: the caller queries the registry itself and picks an instance (e.g. with a library like Ribbon), saving a hop but pushing discovery logic into every client.",
  },
  {
    title: "Load Balancing Across Instances",
    body: "Once the healthy set is known, requests are spread across it — round robin, least connections, or weighted. Combined with health checks, this means traffic only ever goes to live instances, and adding capacity is as simple as starting a new instance that registers itself.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Service Registry", definition: "A live directory of service instances and their addresses, kept current by registration + heartbeats/health checks.", icon: "📖" },
  { term: "Self-Registration", definition: "Instances register themselves on startup and deregister (or expire) on shutdown/failure.", icon: "✍️" },
  { term: "Server-Side Discovery", definition: "Clients call a load balancer that consults the registry and forwards — clients stay dumb. (Kubernetes Services do this.)", icon: "🖥️" },
  { term: "Client-Side Discovery", definition: "The client queries the registry and chooses an instance itself — one fewer hop, more client logic.", icon: "📱" },
  { term: "Health Check", definition: "Periodic probe (/health) that removes failed instances from the registry so traffic avoids them.", icon: "🩺" },
  { term: "Heartbeat / TTL", definition: "Instances renew their registration periodically; a missed heartbeat expires the entry automatically.", icon: "💓" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Autoscaling Breaks Hard-Coded Endpoints",
    scenario: "A service calls 'inventory' at a fixed IP from config. When the inventory service autoscales (new pods on new IPs) or gets rescheduled to another node, calls start failing because the configured address no longer exists.",
    problem: "Static addresses can't survive a dynamic environment where instances are ephemeral. Every scale event or reschedule invalidates the config, causing outages and forcing manual updates.",
    solution: "Register every inventory instance in a service registry (or rely on Kubernetes Services for a stable DNS name + virtual IP). Callers look up 'inventory-service' and load-balance across whatever instances are currently healthy — scaling and rescheduling become transparent.",
    takeaway: "Never hard-code instance addresses in a dynamic system. Discover them through a registry (or platform DNS) so callers always reach the current, healthy set regardless of how instances come and go.",
  },
  {
    title: "Traffic to a Dead Instance",
    scenario: "An instance crashes but callers keep sending requests to it for minutes, returning errors, because nothing removed it from the pool of targets.",
    problem: "Without health checking tied to discovery, the list of targets includes dead instances. Load balancing blindly across a stale list sends a share of traffic into the void.",
    solution: "Configure health checks (HTTP /health with an interval and deregister-after window) so the registry detects the failure within seconds and removes the instance. Load balancers then only ever pick from the live set, and the crashed instance receives no further traffic.",
    takeaway: "Discovery and health checking go together. A registry that actively prunes unhealthy instances ensures load balancing routes only to live targets — turning a crash into a non-event instead of a partial outage.",
  },
];

export default function ServiceDiscoveryPage() {
  return (
    <MotionFade>
      <Section
        title="Service Discovery & Load Balancing"
        subtitle="How services find each other when addresses are ephemeral — the registry, self-registration with health checks, server-side vs client-side discovery, and load balancing across live instances."
      >
        <ServiceDiscoveryVisualizer />
        <ConceptExplainer
          overview="In a dynamic microservice environment, instances come and go constantly, so their network addresses can't be hard-coded. Service discovery solves this with a registry: instances register themselves and heartbeat, and callers look up the current healthy set at runtime, then load-balance across it. Kubernetes builds this in via Services and DNS; standalone systems use Consul, Eureka, or etcd."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Registry lookup & registration", code: CODE_EXAMPLE }}
          whyItMatters="Service discovery is foundational plumbing for any microservice or autoscaled system, and it underlies how Kubernetes networking works. Understanding registries, health checks, and the client-side vs server-side trade-off is essential for designing systems that scale and self-heal — and it's a common interview topic once the conversation reaches inter-service communication."
          pitfalls={[
            "Hard-coding addresses or static lists in a dynamic environment — they go stale on every scale/reschedule.",
            "Discovery without health checks, so the registry hands out dead instances.",
            "Stale registry caches on the client side — a too-long TTL keeps routing to gone instances.",
            "The registry itself being a single point of failure — it must be clustered/highly available.",
            "Reinventing discovery on Kubernetes, which already provides Services, DNS, and load balancing out of the box.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
