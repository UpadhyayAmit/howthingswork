"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const ContainersVisualizer = dynamic(() => import("./ContainersVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `# Declare DESIRED state — Kubernetes continuously reconciles toward it.
apiVersion: apps/v1
kind: Deployment
metadata: { name: orders-api }
spec:
  replicas: 3                      # keep exactly 3 Pods running
  strategy:
    type: RollingUpdate            # zero-downtime deploys
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
  selector: { matchLabels: { app: orders-api } }
  template:
    metadata: { labels: { app: orders-api } }
    spec:
      containers:
        - name: api
          image: registry/orders-api:v2     # change to v2 → triggers rollout
          readinessProbe:                    # don't send traffic until ready
            httpGet: { path: /health, port: 8080 }
          resources:
            requests: { cpu: 100m, memory: 128Mi }   # scheduler placement
            limits:   { cpu: 500m, memory: 256Mi }
---
# A Service gives the Pods one stable DNS name + load-balanced virtual IP.
apiVersion: v1
kind: Service
metadata: { name: orders-api }
spec:
  selector: { app: orders-api }
  ports: [{ port: 80, targetPort: 8080 }]`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Containers: Package Once, Run Anywhere",
    body: "A container bundles an app with its exact dependencies into a portable image that runs identically on any host — solving 'works on my machine'. Unlike VMs, containers share the host kernel, so they're lightweight, start in seconds, and pack densely onto machines.",
  },
  {
    title: "Orchestration: Why Kubernetes",
    body: "Running a handful of containers is easy; running hundreds across many machines — scheduling them, restarting failures, scaling, networking, and rolling out updates — is not. Kubernetes is the orchestrator that automates all of this across a cluster of nodes.",
  },
  {
    title: "Declarative State & Reconciliation",
    body: "You declare desired state ('run 3 replicas of v2') in a manifest; you don't issue imperative commands. Controllers in the control plane continuously compare desired vs actual state and act to close the gap — if a Pod dies, a replacement is started automatically. This reconciliation loop is what gives Kubernetes self-healing.",
  },
  {
    title: "Pods, Services & Rolling Updates",
    body: "A Pod is the smallest deployable unit (one or more containers). A Deployment manages a replica set of identical Pods. A Service gives them a stable DNS name and load-balances across them. A rolling update surges new-version Pods up and drains old ones gradually — keeping capacity available throughout for zero-downtime deploys (with instant rollback if a new version misbehaves).",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Container", definition: "A lightweight, portable package of an app + its dependencies sharing the host kernel. Starts fast, runs anywhere.", icon: "📦" },
  { term: "Pod", definition: "Kubernetes' smallest deployable unit — one or more tightly-coupled containers sharing network and storage.", icon: "🫛" },
  { term: "Deployment", definition: "Declares a desired number of identical Pod replicas and manages rollouts/rollbacks of new versions.", icon: "📋" },
  { term: "Reconciliation Loop", definition: "Controllers continuously drive actual state toward declared desired state — the source of self-healing.", icon: "🔁" },
  { term: "Service", definition: "A stable DNS name + virtual IP that load-balances across a Deployment's healthy Pods.", icon: "🌐" },
  { term: "Rolling Update", definition: "Gradually replacing Pods with a new version while keeping capacity, enabling zero-downtime deploys.", icon: "🚀" },
];

const USE_CASES: UseCase[] = [
  {
    title: "A Crashed Node at 3 AM — and Nobody Paged",
    scenario: "A node hosting several service Pods dies overnight. In the old VM world this meant a pager alert and manual recovery. With Kubernetes, by the time anyone looked, the affected Pods were already running again on healthy nodes.",
    problem: "Hardware and processes fail unpredictably. Manual recovery is slow, error-prone, and doesn't scale across hundreds of services — and it always seems to happen at the worst time.",
    solution: "Because the Deployment declares 'keep N replicas running', the controller detected the lost Pods (actual < desired) and rescheduled replacements on other nodes automatically. The Service updated its endpoints to the new healthy Pods, and traffic kept flowing.",
    takeaway: "Declarative desired state + reconciliation gives self-healing for free. You describe what should be running; Kubernetes makes reality match it continuously, turning node failures into non-events.",
  },
  {
    title: "Shipping 20× a Day Without Downtime (and Safe Rollback)",
    scenario: "A team wants to deploy frequently, but each release used to require a maintenance window because restarting all instances dropped requests, and a bad release meant a scramble to revert.",
    problem: "Replacing all instances at once causes downtime, and rolling back a faulty manual deploy is slow and risky — discouraging frequent, small releases.",
    solution: "Use a RollingUpdate strategy with readiness probes: Kubernetes brings up new-version Pods, waits until they pass their health check before sending traffic, then drains old Pods one batch at a time. If the new version misbehaves, kubectl rollout undo instantly reverts to the previous ReplicaSet.",
    takeaway: "Rolling updates with readiness probes give zero-downtime deploys and one-command rollback, making frequent, low-risk releases routine instead of a scheduled event.",
  },
];

export default function ContainersPage() {
  return (
    <MotionFade>
      <Section
        title="Containers & Kubernetes"
        subtitle="How containers and orchestration run microservices at scale — declarative desired state, the reconciliation loop that self-heals, Pods and Services, and zero-downtime rolling updates."
      >
        <ContainersVisualizer />
        <ConceptExplainer
          overview="Containers package applications into portable, lightweight units; Kubernetes orchestrates them across a cluster. Its core idea is declarative: you describe the desired state, and controllers continuously reconcile reality toward it — restarting failed Pods, scaling, and rolling out new versions automatically. This is what makes microservices operable at scale, with self-healing and zero-downtime deploys built in."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Deployment + Service manifest", code: CODE_EXAMPLE }}
          whyItMatters="Containers and Kubernetes are the de facto runtime for microservices, and understanding declarative state, reconciliation, Pods/Services, and rolling updates is essential for deploying and operating modern systems — and increasingly expected in interviews. The mental model (desired vs actual state) explains nearly everything Kubernetes does."
          pitfalls={[
            "No readiness/liveness probes — traffic hits Pods before they're ready, or dead Pods aren't restarted.",
            "Missing resource requests/limits — the scheduler can't place Pods well and a noisy Pod starves neighbors.",
            "Treating Pods as pets with local state — Pods are ephemeral; persist state externally (volumes, DBs).",
            "Rolling updates with maxUnavailable too high (or no surge), causing capacity dips and dropped requests.",
            "Adopting Kubernetes' full complexity for a tiny app that a single container or PaaS would serve better.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
