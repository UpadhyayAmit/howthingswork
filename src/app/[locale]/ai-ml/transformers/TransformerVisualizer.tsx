"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#06b6d4";

const TOKENS = ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "tired"];

// illustrative attention: distance decay + self + a strong "it"→"animal" coreference link
function attention(q: number) {
  const raw = TOKENS.map((_, j) => {
    let w = Math.exp(-Math.abs(q - j) * 0.45);
    if (q === j) w += 0.4;
    if (q === 7 && j === 1) w += 2.2; // "it" attends to "animal"
    if (q === 7 && j === 9) w += 0.6; // and somewhat to "tired"
    return w;
  });
  const sum = raw.reduce((s, v) => s + v, 0);
  return raw.map((v) => v / sum);
}

export default function TransformerVisualizer() {
  const [q, setQ] = useState(7); // default: "it"
  const weights = useMemo(() => attention(q), [q]);
  const top = useMemo(() => weights.map((w, j) => ({ j, w })).sort((a, b) => b.w - a.w).slice(0, 3).map((x) => x.j), [weights]);

  return (
    <Panel title="Self-Attention — What Each Token Looks At" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="text-xs font-mono text-text-secondary">
          Click a <span style={{ color: ACCENT }}>query</span> token — its color shows how much attention it pays to every other token (the key).
        </div>

        {/* token row */}
        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex flex-wrap gap-2 justify-center">
            {TOKENS.map((t, j) => {
              const isQuery = j === q;
              const w = weights[j];
              return (
                <button key={j} onClick={() => setQ(j)} className="flex flex-col items-center gap-1">
                  <motion.span
                    animate={isQuery ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                    className="px-2.5 py-1.5 rounded-md text-[12px] font-mono border"
                    style={{
                      borderColor: isQuery ? "#fff" : top.includes(j) ? ACCENT : "#374151",
                      backgroundColor: `rgba(6,182,212,${isQuery ? 0.0 : Math.min(0.85, w * 1.8)})`,
                      color: isQuery ? ACCENT : w > 0.18 ? "#fff" : "#9ca3af",
                      boxShadow: isQuery ? `0 0 0 1px ${ACCENT}` : "none",
                    }}
                  >
                    {t}
                  </motion.span>
                  <div className="w-full h-1 rounded-full bg-black/40 overflow-hidden" style={{ minWidth: 28 }}>
                    <div className="h-full rounded-full" style={{ width: `${w * 100}%`, backgroundColor: isQuery ? "#6b7280" : ACCENT }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-3 font-mono text-[11px]">
          <span className="text-text-secondary">query token: </span>
          <span style={{ color: ACCENT }}>&quot;{TOKENS[q]}&quot;</span>
          <span className="text-text-secondary"> attends most to: </span>
          <span style={{ color: ACCENT }}>{top.map((j) => `"${TOKENS[j]}"`).join(", ")}</span>
          {q === 7 && <div className="text-text-secondary mt-1">↳ the model resolves &quot;it&quot; → &quot;animal&quot; via attention (coreference)</div>}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Self-attention lets every token look at every other token and weigh how relevant each is to it — computed as scaled dot-products of Query·Key vectors, turned into weights that mix the Value vectors. This is how a transformer resolves &quot;it&quot; to &quot;animal&quot; and captures long-range context in parallel (no recurrence). Stack many attention heads and layers, add positional encoding so order matters, and you get the architecture behind every modern LLM.
        </p>
      </div>
    </Panel>
  );
}
