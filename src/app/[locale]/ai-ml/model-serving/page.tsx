"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const ModelServingVisualizer = dynamic(() => import("./ModelServingVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `# Inference cost is dominated by GPU memory + how fully you use the GPU.

# Quantization: shrink weights → less memory, faster, slight quality loss.
#   FP32 (28GB) → FP16 (14GB) → INT8 (7GB) → INT4 (3.5GB)  for a 7B model
# Often the difference between fitting on ONE GPU or needing several.

# Serving stacks (vLLM, TGI, TensorRT-LLM) optimize throughput with:
#   - Continuous batching: merge incoming requests into in-flight batches
#   - PagedAttention / KV-cache management: pack more concurrent sequences
#   - Speculative decoding: a small model drafts tokens a big model verifies

# Mental model of the two metrics you tune:
latency    = time_to_first_token + tokens * time_per_token   # what a user feels
throughput = requests_served_per_second                       # what you pay for

# Export to a portable runtime when deploying outside Python:
#   torch.onnx.export(model, ...)  → run with ONNX Runtime / TensorRT`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Training vs Serving",
    body: "Training a model is a one-time (expensive) job; serving it is the ongoing cost that scales with users. Inference has different constraints — tight latency budgets, high request volume, and GPU memory limits — so it's a distinct engineering discipline focused on doing more with less hardware.",
  },
  {
    title: "Quantization",
    body: "Models are stored as numbers; quantization reduces their precision (FP32 → FP16 → INT8 → INT4). This shrinks memory footprint and speeds up computation, usually for only a small drop in quality. It's frequently what lets a large model fit on a single GPU instead of several — a huge cost difference.",
  },
  {
    title: "Batching",
    body: "GPUs are massively parallel, so serving one request at a time wastes them. Batching processes many requests together in one pass, dramatically increasing throughput (requests/second) at the cost of a little added latency. Continuous (in-flight) batching, used by vLLM and TGI, merges new requests into running batches for near-optimal utilization.",
  },
  {
    title: "Latency, Throughput & the Budget",
    body: "Two metrics drive everything: latency (what a user feels — time-to-first-token plus per-token time) and throughput (what you pay for — requests served per second). Optimizations like KV-cache management, PagedAttention, and speculative decoding push both. The goal is to meet your latency SLO and quality bar at the lowest cost per request.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Quantization", definition: "Lowering weight precision (FP16/INT8/INT4) to cut memory and latency for a small quality trade-off.", icon: "📉" },
  { term: "Batching", definition: "Serving many requests in one GPU pass to maximize throughput; continuous batching merges them in-flight.", icon: "📦" },
  { term: "KV Cache", definition: "Caching attention keys/values for generated tokens so each new token is cheap — but it grows with context length.", icon: "🗃️" },
  { term: "Latency vs Throughput", definition: "Per-request speed (user-facing) vs requests/sec (cost). Batching trades a little latency for lots of throughput.", icon: "⚖️" },
  { term: "Serving Engines", definition: "vLLM, TGI, TensorRT-LLM, ONNX Runtime — runtimes that implement these optimizations for you.", icon: "⚙️" },
  { term: "Speculative Decoding", definition: "A small model drafts tokens that the large model verifies in bulk, cutting latency.", icon: "🎲" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Fitting a Big Model on a Small Budget",
    scenario: "A team wants to self-host a 7B model but their FP32 footprint (~28GB) won't fit on the single 24GB GPU they can afford, and renting multi-GPU instances blows the budget.",
    problem: "Full-precision weights exceed available GPU memory, forcing expensive multi-GPU hardware. The naive serving setup also handles one request at a time, wasting the GPU and inflating cost-per-request.",
    solution: "Quantize the model to INT8 (~7GB) so it comfortably fits on the 24GB GPU with room for the KV cache, and serve it with vLLM's continuous batching to maximize utilization. Latency stays within budget, throughput jumps, and quality drops only slightly — all on one affordable GPU.",
    takeaway: "Quantization plus batching are the two biggest levers for cheap inference. They often turn 'needs several GPUs, one request at a time' into 'one GPU, high throughput' with negligible quality loss.",
  },
  {
    title: "Slow First Token in a Chat UI",
    scenario: "A chat product feels sluggish: users wait seconds before any text appears, even though total generation time is fine. Engagement drops because the UI seems frozen.",
    problem: "The team optimized total latency but ignored time-to-first-token and didn't stream output. Users perceive the long initial wait as the app being broken, regardless of overall speed.",
    solution: "Stream tokens as they're generated so text appears immediately, and reduce time-to-first-token with a warmed-up model, prompt caching, and right-sized batching. Perceived latency drops sharply even though total compute is similar.",
    takeaway: "For interactive UIs, perceived latency (time-to-first-token + streaming) matters more than total time. Stream output and optimize the first token — users forgive a steady stream far more than a frozen screen.",
  },
];

export default function ModelServingPage() {
  return (
    <MotionFade>
      <Section
        title="Model Serving & Inference"
        subtitle="Running models efficiently in production — quantization to fit memory, batching for throughput, the latency-vs-throughput trade-off, and the serving engines that optimize it all."
      >
        <ModelServingVisualizer />
        <ConceptExplainer
          overview="Serving a model is the ongoing cost that scales with usage, governed by GPU memory and latency budgets. Quantization shrinks models (often onto a single GPU) for a small quality hit; batching maximizes GPU utilization and throughput. Modern serving engines (vLLM, TGI, TensorRT-LLM) combine continuous batching, KV-cache management, and speculative decoding to meet latency SLOs at the lowest cost per request."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Inference optimization levers", code: CODE_EXAMPLE }}
          whyItMatters="Inference, not training, is where most AI systems spend their money and where users feel performance. Understanding quantization, batching, the latency/throughput trade-off, and serving engines is core to deploying models cost-effectively — and a practical, increasingly common topic for ML-platform and AI-engineering interviews."
          pitfalls={[
            "Optimizing total latency while ignoring time-to-first-token and streaming — UIs feel frozen.",
            "Over-quantizing (e.g. INT4) on quality-sensitive tasks, degrading outputs to save a little memory.",
            "Serving one request at a time, leaving the GPU massively underutilized.",
            "Forgetting the KV cache grows with context length — long prompts can blow GPU memory at high concurrency.",
            "Rolling your own serving loop instead of using vLLM/TGI/TensorRT-LLM, which already implement the hard optimizations.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
