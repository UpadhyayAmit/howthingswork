"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#10b981";

const CHUNKS = [
  "Acme returns: items may be returned within 30 days for a full refund.",
  "Acme ships to 40 countries; standard delivery is 5–7 business days.",
  "Acme support is available 9am–5pm PST on weekdays.",
  "The Acme Pro plan costs $99/month, billed annually.",
];

const QUERIES = [
  { q: "What's the return window?", chunk: 0, answer: "You can return items within 30 days for a full refund. [source: returns]", halluc: "I believe returns are accepted within 14 days — but policies vary, so please check." },
  { q: "How much is Pro?", chunk: 3, answer: "The Acme Pro plan is $99/month, billed annually. [source: pricing]", halluc: "Pro is around $49–$79/month, depending on the tier (approximate)." },
  { q: "Do you ship internationally?", chunk: 1, answer: "Yes — Acme ships to 40 countries, with 5–7 business day standard delivery. [source: shipping]", halluc: "I think international shipping may be available, but I'm not certain of the details." },
];

const STAGES = ["Embed query", "Retrieve top-k", "Augment prompt", "Generate"];

export default function RagVisualizer() {
  const [ragOn, setRagOn] = useState(true);
  const [qi, setQi] = useState(0);
  const [stage, setStage] = useState(-1);
  const [retrieved, setRetrieved] = useState<number | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setAnswer(null);
    setRetrieved(null);
    const query = QUERIES[qi];

    if (!ragOn) {
      setStage(3);
      await sleep(700);
      setAnswer(query.halluc);
      setStage(-1);
      setRunning(false);
      return;
    }

    for (let s = 0; s < STAGES.length; s++) {
      setStage(s);
      if (s === 1) {
        await sleep(400);
        setRetrieved(query.chunk);
      }
      await sleep(650);
    }
    setAnswer(query.answer);
    setStage(-1);
    setRunning(false);
  }, [qi, ragOn, running]);

  return (
    <Panel title="RAG — Retrieval-Augmented Generation" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {QUERIES.map((query, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQi(idx);
                setAnswer(null);
                setRetrieved(null);
              }}
              disabled={running}
              className="px-2.5 py-1 rounded-md text-[11px] font-mono border transition-all"
              style={{
                borderColor: qi === idx ? ACCENT : "#374151",
                backgroundColor: qi === idx ? `${ACCENT}20` : "transparent",
                color: qi === idx ? ACCENT : "#9ca3af",
              }}
            >
              {query.q}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Ask
          </Button>
          <button
            onClick={() => setRagOn((v) => !v)}
            disabled={running}
            className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
            style={{
              borderColor: ragOn ? ACCENT : "#ef444460",
              backgroundColor: ragOn ? `${ACCENT}15` : "#ef444412",
              color: ragOn ? ACCENT : "#ef4444",
            }}
          >
            RAG: {ragOn ? "ON (grounded)" : "OFF (from memory)"}
          </button>
        </div>

        {/* pipeline stages */}
        {ragOn && (
          <div className="flex items-center justify-between gap-1">
            {STAGES.map((st, i) => (
              <div key={st} className="flex items-center gap-1 flex-1">
                <div
                  className="flex-1 rounded-md border px-1.5 py-1.5 text-center text-[10px] font-mono transition-all"
                  style={{
                    borderColor: stage === i ? ACCENT : "#374151",
                    backgroundColor: stage === i ? `${ACCENT}18` : "#1a1a1a",
                    color: stage === i ? ACCENT : "#9ca3af",
                  }}
                >
                  {st}
                </div>
                {i < STAGES.length - 1 && <span className="text-text-secondary/40 text-xs">→</span>}
              </div>
            ))}
          </div>
        )}

        {/* knowledge base */}
        <div className="rounded-lg border border-border bg-black/30 p-3">
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">
            {ragOn ? "vector store · knowledge base" : "knowledge base (NOT consulted — RAG off)"}
          </div>
          <div className="space-y-1.5">
            {CHUNKS.map((c, i) => {
              const hit = retrieved === i;
              return (
                <motion.div
                  key={i}
                  animate={hit ? { scale: [1, 1.01, 1] } : {}}
                  className="rounded-md border px-2.5 py-1.5 text-[11px] font-mono"
                  style={{
                    borderColor: hit ? ACCENT : "#374151",
                    backgroundColor: hit ? `${ACCENT}12` : "#1a1a1a",
                    color: hit ? "#d1fae5" : ragOn ? "#9ca3af" : "#4b5563",
                    opacity: ragOn ? 1 : 0.5,
                  }}
                >
                  {hit && <span style={{ color: ACCENT }}>✓ retrieved · </span>}
                  {c}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* answer */}
        <div className="rounded-lg border border-border bg-black/40 p-3 min-h-[64px]">
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-1">LLM answer</div>
          <AnimatePresence mode="wait">
            {answer ? (
              <motion.div
                key={answer}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs font-mono"
                style={{ color: ragOn ? "#22c55e" : "#ef4444" }}
              >
                {ragOn ? "✓ " : "⚠ "}
                {answer}
              </motion.div>
            ) : (
              <span className="text-text-secondary/50 italic text-xs font-mono">ask a question…</span>
            )}
          </AnimatePresence>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          RAG grounds an LLM in your data instead of relying on its frozen training memory. The query is embedded, the most relevant chunks are retrieved from a vector store, and they&apos;re injected into the prompt as context — so the model answers from real, current, citable sources. Turn RAG off and the same question gets a vague or hallucinated answer. RAG is how you give a model private, fresh knowledge without retraining it.
        </p>
      </div>
    </Panel>
  );
}
