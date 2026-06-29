"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#ec4899";

type Approach = "prompt" | "fewshot" | "rag" | "finetune";

const APPROACHES: Record<Approach, { name: string; changes: string; data: string; cost: string; freshness: string; best: string }> = {
  prompt: { name: "Prompt Engineering", changes: "Just the instructions", data: "None", cost: "💲 lowest", freshness: "Instant", best: "Steering tone/format, quick iteration, most tasks" },
  fewshot: { name: "Few-Shot Prompting", changes: "Examples in the prompt", data: "A handful of examples", cost: "💲 low (more tokens)", freshness: "Instant", best: "Teaching a format/pattern by demonstration" },
  rag: { name: "RAG", changes: "Adds retrieved context", data: "A document corpus", cost: "💲💲 medium", freshness: "Live (re-index)", best: "Injecting private/current KNOWLEDGE with citations" },
  finetune: { name: "Fine-Tuning", changes: "The model's weights", data: "100s–1000s of labeled examples", cost: "💲💲💲 highest", freshness: "Frozen (retrain to update)", best: "Baking in BEHAVIOR/style/skill, latency-sensitive" },
};

export default function FineTuningVisualizer() {
  const [a, setA] = useState<Approach>("prompt");
  const [lora, setLora] = useState(true);
  const info = APPROACHES[a];

  return (
    <Panel title="Adapt an LLM: Prompt · Few-Shot · RAG · Fine-Tune" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(APPROACHES) as Approach[]).map((k) => (
            <button
              key={k}
              onClick={() => setA(k)}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: a === k ? ACCENT : "#374151",
                backgroundColor: a === k ? `${ACCENT}20` : "transparent",
                color: a === k ? ACCENT : "#9ca3af",
              }}
            >
              {APPROACHES[k].name}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={a} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <Cell label="Changes" value={info.changes} />
            <Cell label="Data needed" value={info.data} />
            <Cell label="Cost" value={info.cost} />
            <Cell label="Freshness" value={info.freshness} />
            <Cell label="Best for" value={info.best} highlight />
          </motion.div>
        </AnimatePresence>

        {/* LoRA visual when fine-tuning */}
        {a === "finetune" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-lg border border-border bg-black/30 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono text-text-secondary">Fine-tune strategy</span>
              <div className="flex gap-1.5">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    onClick={() => setLora(v)}
                    className="px-2 py-1 rounded-md text-[10px] font-mono border"
                    style={{
                      borderColor: lora === v ? ACCENT : "#374151",
                      backgroundColor: lora === v ? `${ACCENT}18` : "transparent",
                      color: lora === v ? ACCENT : "#9ca3af",
                    }}
                  >
                    {v ? "LoRA / QLoRA (PEFT)" : "Full fine-tune"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 justify-center">
              {/* frozen base */}
              <div className="text-center">
                <div
                  className="w-24 h-24 rounded-lg grid place-items-center text-[10px] font-mono"
                  style={{
                    backgroundColor: lora ? "#1f293720" : `${ACCENT}25`,
                    border: `2px solid ${lora ? "#374151" : ACCENT}`,
                    color: lora ? "#6b7280" : "#fff",
                  }}
                >
                  W (7B)
                  <br />
                  {lora ? "❄ frozen" : "🔥 all trained"}
                </div>
                <div className="text-[9px] font-mono text-text-secondary mt-1">base weights</div>
              </div>
              <span className="text-text-secondary">+</span>
              {/* adapter */}
              <div className="text-center">
                <div
                  className="w-16 h-24 rounded-lg grid place-items-center text-[10px] font-mono"
                  style={{
                    backgroundColor: lora ? `${ACCENT}25` : "#1f293720",
                    border: `2px solid ${lora ? ACCENT : "#374151"}`,
                    color: lora ? "#fff" : "#6b7280",
                    opacity: lora ? 1 : 0.4,
                  }}
                >
                  A·B
                  <br />
                  {lora ? "🔥 trained" : "—"}
                </div>
                <div className="text-[9px] font-mono text-text-secondary mt-1">low-rank adapter</div>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                <span>trainable parameters</span>
                <span style={{ color: ACCENT }}>{lora ? "~0.2% (millions)" : "100% (7 billion)"}</span>
              </div>
              <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                <motion.div className="h-full rounded-full" style={{ backgroundColor: ACCENT }} animate={{ width: lora ? "2%" : "100%" }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
              </div>
              <div className="text-[10px] font-mono text-text-secondary mt-1.5">
                {lora
                  ? "LoRA freezes the huge base model and trains tiny low-rank adapter matrices — cheap, fast, swappable. QLoRA adds 4-bit quantization to fit on a single GPU."
                  : "Full fine-tuning updates every weight — most powerful, but needs lots of GPU memory and risks catastrophic forgetting."}
              </div>
            </div>
          </motion.div>
        )}

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Reach for the cheapest tool that works, in order: prompt engineering → few-shot examples → RAG (for knowledge) → fine-tuning (for behavior). A key rule of thumb: use RAG to give the model new FACTS, and fine-tuning to teach it a new SKILL, style, or output format. When you do fine-tune, parameter-efficient methods like LoRA/QLoRA update a tiny fraction of weights — most of the benefit at a fraction of the cost.
        </p>
      </div>
    </Panel>
  );
}

function Cell({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-surface/40 p-2.5">
      <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">{label}</div>
      <div className="text-[11px] font-mono mt-0.5" style={{ color: highlight ? ACCENT : "#d1d5db" }}>
        {value}
      </div>
    </div>
  );
}
