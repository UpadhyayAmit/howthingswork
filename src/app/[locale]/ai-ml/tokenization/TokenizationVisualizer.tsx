"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#f59e0b";

// illustrative BPE-style splits (real tokenizers vary; these show the idea)
const SAMPLES: { label: string; text: string; tokens: string[] }[] = [
  { label: "common words", text: "the quick brown fox", tokens: ["the", " quick", " brown", " fox"] },
  { label: "rare word", text: "tokenization", tokens: ["token", "ization"] },
  { label: "made-up word", text: "unbelievableness", tokens: ["un", "bel", "iev", "able", "ness"] },
  { label: "code + symbols", text: "price = $0.03;", tokens: ["price", " =", " $", "0", ".", "03", ";"] },
  { label: "emoji + unicode", text: "café 🚀 日本", tokens: ["caf", "é", " ", "🚀", " ", "日", "本"] },
];

const CHIP_COLORS = ["#f59e0b", "#06b6d4", "#a855f7", "#10b981", "#ec4899", "#3b82f6"];
const DEMO_BUDGET = 12;

export default function TokenizationVisualizer() {
  const [i, setI] = useState(0);
  const s = SAMPLES[i];
  const count = s.tokens.length;
  const chars = s.text.length;

  return (
    <Panel title="Tokenization — How Text Becomes Tokens" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {SAMPLES.map((sm, idx) => (
            <button
              key={sm.label}
              onClick={() => setI(idx)}
              className="px-2.5 py-1 rounded-md text-[11px] font-mono border transition-all"
              style={{
                borderColor: i === idx ? ACCENT : "#374151",
                backgroundColor: i === idx ? `${ACCENT}20` : "transparent",
                color: i === idx ? ACCENT : "#9ca3af",
              }}
            >
              {sm.label}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-1">input text</div>
          <div className="font-mono text-sm text-text-primary mb-3">&quot;{s.text}&quot;</div>

          <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">tokens</div>
          <div className="flex flex-wrap gap-1.5">
            {s.tokens.map((t, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.05 }}
                className="px-2 py-1 rounded-md font-mono text-[12px] border"
                style={{
                  borderColor: `${CHIP_COLORS[idx % CHIP_COLORS.length]}80`,
                  backgroundColor: `${CHIP_COLORS[idx % CHIP_COLORS.length]}18`,
                  color: CHIP_COLORS[idx % CHIP_COLORS.length],
                }}
              >
                {t.replace(/ /g, "␣")}
                <span className="text-[8px] text-text-secondary ml-1">#{idx}</span>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat label="Tokens" value={String(count)} color={ACCENT} />
          <Stat label="Characters" value={String(chars)} color="#06b6d4" />
          <Stat label="Chars / token" value={(chars / count).toFixed(1)} color="#10b981" />
        </div>

        {/* context window meter */}
        <div className="rounded-lg border border-border bg-surface/40 p-3">
          <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1.5">
            <span>context window (demo budget {DEMO_BUDGET} tokens)</span>
            <span style={{ color: count > DEMO_BUDGET ? "#ef4444" : ACCENT }}>{count}/{DEMO_BUDGET}</span>
          </div>
          <div className="h-2.5 rounded-full bg-black/40 overflow-hidden">
            <motion.div className="h-full rounded-full" style={{ backgroundColor: count > DEMO_BUDGET ? "#ef4444" : ACCENT }} animate={{ width: `${Math.min(100, (count / DEMO_BUDGET) * 100)}%` }} />
          </div>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          LLMs don&apos;t see characters or words — they see tokens, subword pieces from a fixed vocabulary built by algorithms like BPE or SentencePiece. Common words are one token; rare words split into several; spaces, symbols, code, and non-Latin scripts cost extra tokens. A rough rule: ~4 characters ≈ 1 token (~¾ of a word). Everything is billed and bounded in tokens — the model&apos;s context window (today 128K–1M+) is a token budget you must manage.
        </p>
      </div>
    </Panel>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface/40 py-2">
      <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">{label}</div>
      <div className="text-sm font-mono font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}
