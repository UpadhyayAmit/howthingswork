"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const FineTuningVisualizer = dynamic(() => import("./FineTuningVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `# Climb the ladder of adaptation — cheapest first.

# 1) Prompt engineering — change instructions, zero training:
system = "You are a terse SQL expert. Reply with ONLY the query, no prose."

# 2) Few-shot — teach a pattern with examples in the prompt:
examples = [("active users last 7d", "SELECT ... WHERE last_seen > now()-'7d'"), ...]

# 3) RAG — inject KNOWLEDGE (facts the model wasn't trained on) at query time.

# 4) Fine-tune — change the WEIGHTS to bake in behavior/style/skill.
#    Prefer LoRA/QLoRA (PEFT): freeze the base, train tiny adapters.
from peft import LoraConfig, get_peft_model
config = LoraConfig(r=8, lora_alpha=16, target_modules=["q_proj","v_proj"],
                    lora_dropout=0.05, task_type="CAUSAL_LM")
model = get_peft_model(base_model, config)   # ~0.2% of params are trainable
# QLoRA = load the base in 4-bit, then LoRA → fine-tune a 7B+ model on one GPU.

# RULE: RAG for new FACTS, fine-tuning for new BEHAVIOR/format/style.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "The Ladder of Adaptation",
    body: "There's a spectrum of ways to make an LLM do what you want, from cheapest to most involved: prompt engineering, few-shot examples, RAG, and fine-tuning. The discipline is to climb the ladder only as far as you must — most problems are solved by a better prompt or RAG, not by training.",
  },
  {
    title: "Prompt Engineering & Few-Shot",
    body: "Prompt engineering shapes behavior purely through instructions — instant, free, and endlessly iterable. Few-shot adds a handful of examples in the prompt to demonstrate the desired pattern or format. Together they handle a surprising share of use cases with no training and no infrastructure.",
  },
  {
    title: "Facts vs Behavior: RAG vs Fine-Tuning",
    body: "The key decision rule: use RAG to give the model new knowledge (facts, private/current data) and fine-tuning to give it new behavior (a consistent style, output format, tone, or specialized skill). Fine-tuning bakes patterns into the weights; it does not reliably teach new facts and can't keep them current.",
  },
  {
    title: "Parameter-Efficient Fine-Tuning (LoRA/QLoRA)",
    body: "Full fine-tuning updates every weight — powerful but expensive and memory-hungry, with a risk of catastrophic forgetting. LoRA freezes the base model and trains small low-rank adapter matrices (~0.1–1% of parameters), capturing most of the benefit cheaply. QLoRA adds 4-bit quantization so you can fine-tune large models on a single GPU, and adapters are tiny and swappable.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Prompt Engineering", definition: "Steering the model via instructions alone — no training, instant iteration, lowest cost.", icon: "✍️" },
  { term: "Few-Shot", definition: "Putting a few examples in the prompt to demonstrate the desired pattern or format.", icon: "🎯" },
  { term: "Fine-Tuning", definition: "Updating model weights on labeled examples to bake in behavior, style, or a skill.", icon: "🔧" },
  { term: "LoRA / PEFT", definition: "Parameter-efficient fine-tuning that freezes the base and trains tiny low-rank adapters (~0.2% of params).", icon: "🧬" },
  { term: "QLoRA", definition: "LoRA on a 4-bit quantized base model — fine-tune large models on a single consumer GPU.", icon: "📉" },
  { term: "RAG vs Fine-Tune", definition: "RAG for new FACTS (knowledge), fine-tuning for new BEHAVIOR (style/format/skill). Often combine both.", icon: "⚖️" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Fine-Tuning to Fix a Knowledge Gap (the Wrong Tool)",
    scenario: "A team wants the model to answer questions about their constantly-changing product catalog, so they fine-tune it on the catalog. Answers are still wrong and stale, and every catalog update would require retraining.",
    problem: "They used fine-tuning to inject facts. Fine-tuning teaches behavior/patterns, not reliable, updatable knowledge — the model blurs and hallucinates facts, and frozen weights can't track a changing catalog.",
    solution: "Switch to RAG: index the catalog in a vector store and retrieve the relevant entries at query time. Knowledge stays current (just re-index), answers are grounded and citable, and there's no retraining. Reserve fine-tuning for behavior, like enforcing a strict response format.",
    takeaway: "Match the tool to the need: RAG for facts, fine-tuning for behavior. Trying to fine-tune knowledge into a model is expensive, stale, and hallucination-prone — RAG is the right answer for current, factual data.",
  },
  {
    title: "Baking in a Consistent Output Format Cheaply",
    scenario: "An app needs the model to always return responses in a very specific structured style. Prompt instructions get it right most of the time, but it occasionally drifts — and the long formatting instructions inflate every prompt's token cost.",
    problem: "Behavior that must be reliable and is hard to fully specify in a prompt is a poor fit for prompting alone; the long instructions are costly and still imperfect, and full fine-tuning seems too expensive.",
    solution: "Fine-tune with LoRA on a few hundred examples of the desired format. The adapter bakes the behavior into the model, so outputs are consistent without verbose prompt instructions — and LoRA/QLoRA makes the training cheap and the adapter tiny and swappable.",
    takeaway: "When a behavior must be reliable and is hard to fully prompt, LoRA fine-tuning bakes it in cheaply. Parameter-efficient methods make fine-tuning a practical, low-cost option — not a last resort.",
  },
];

export default function FineTuningPage() {
  return (
    <MotionFade>
      <Section
        title="Fine-Tuning vs Prompt Engineering"
        subtitle="Choosing how to adapt an LLM — the ladder from prompting to few-shot to RAG to fine-tuning, the facts-vs-behavior rule, and parameter-efficient LoRA/QLoRA."
      >
        <FineTuningVisualizer />
        <ConceptExplainer
          overview="There are several ways to make an LLM do what you want, from prompt engineering and few-shot examples to RAG and fine-tuning. The art is choosing the cheapest approach that works: most needs are met by prompting or RAG. The key rule — RAG for new facts, fine-tuning for new behavior — plus parameter-efficient methods like LoRA/QLoRA, lets you adapt models effectively without unnecessary cost."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "The adaptation ladder + LoRA config", code: CODE_EXAMPLE }}
          whyItMatters="Knowing when to prompt, retrieve, or fine-tune is one of the most practical and cost-impactful decisions in AI engineering — and a frequent interview question. The facts-vs-behavior heuristic and parameter-efficient fine-tuning (LoRA/QLoRA) are essential modern knowledge for building capable AI features without burning budget on the wrong approach."
          pitfalls={[
            "Fine-tuning to add knowledge — it teaches behavior, not reliable/updatable facts; use RAG instead.",
            "Jumping to fine-tuning before exhausting prompt engineering, few-shot, and RAG.",
            "Full fine-tuning when LoRA/QLoRA would do — wasting GPU memory and risking catastrophic forgetting.",
            "Too little or low-quality training data, producing an overfit or worse model.",
            "Forgetting fine-tuned knowledge goes stale — you must retrain to update it, unlike RAG.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
