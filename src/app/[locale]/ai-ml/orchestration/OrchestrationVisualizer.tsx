"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

const LINKS = [
  { name: "Memory", io: "loads prior turns → chat_history" },
  { name: "PromptTemplate", io: "fills {history} + {input} into messages" },
  { name: "Chat Model", io: "LLM generates a response" },
  { name: "Output Parser", io: "structures text → typed object" },
];

const DATA = [
  '{ input: "summarize in 1 line" }',
  "+ chat_history: [prev turns]",
  "→ [system, history…, user msg]",
  '→ "Here is a one-line summary…"',
  "→ { summary: string } ✓",
];

export default function OrchestrationVisualizer() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    for (let i = 0; i < LINKS.length; i++) {
      setStep(i);
      await sleep(700);
    }
    await sleep(400);
    setStep(LINKS.length); // done
    await sleep(400);
    setStep(-1);
    setRunning(false);
  }, [running]);

  return (
    <Panel title="Orchestration — Composing a Chain" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Run chain
          </Button>
          <span className="text-[11px] font-mono text-text-secondary">prompt | model | parser — composed as one pipeline</span>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          {/* data in */}
          <div className="text-center mb-2">
            <span className="text-[10px] font-mono px-2 py-1 rounded border border-border bg-surface/40 text-text-secondary">{DATA[0]}</span>
          </div>

          <div className="space-y-2">
            {LINKS.map((l, i) => {
              const active = step === i;
              const done = step > i || step === LINKS.length;
              return (
                <div key={l.name}>
                  <div className="text-center text-text-secondary/40 text-xs leading-none">↓</div>
                  <motion.div
                    animate={active ? { scale: [1, 1.02, 1] } : { scale: 1 }}
                    className="rounded-lg border px-3 py-2 flex items-center justify-between"
                    style={{
                      borderColor: active ? ACCENT : done ? `${ACCENT}40` : "#374151",
                      backgroundColor: active ? `${ACCENT}15` : "#1a1a1a",
                    }}
                  >
                    <span className="text-xs font-mono font-semibold" style={{ color: active ? ACCENT : done ? "#c4b5fd" : "#9ca3af" }}>
                      {l.name}
                    </span>
                    <span className="text-[10px] font-mono text-text-secondary">{l.io}</span>
                  </motion.div>
                  {(active || (done && step <= LINKS.length)) && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center mt-1">
                      <span className="text-[10px] font-mono" style={{ color: ACCENT }}>{DATA[i + 1]}</span>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>

          {/* memory side note */}
          <div className="mt-3 text-[10px] font-mono text-text-secondary text-center">
            Memory persists across runs so the chain remembers the conversation.
          </div>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Orchestration frameworks let you compose LLM apps from reusable pieces — prompt templates, models, output parsers, memory, retrievers, and tools — instead of hand-wiring raw API calls. LangChain pipes them with LCEL (prompt | model | parser); Semantic Kernel registers functions/plugins on a Kernel and uses automatic function calling. Both give you structure, swappable components, memory, and streaming — and both lean toward agent/graph runtimes (LangGraph) for stateful, multi-step flows.
        </p>
      </div>
    </Panel>
  );
}
