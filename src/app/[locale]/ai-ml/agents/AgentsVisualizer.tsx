"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#10b981";

type Kind = "thought" | "action" | "observation" | "answer";
interface Step {
  kind: Kind;
  text: string;
  tool?: string;
}

const TRACE: Step[] = [
  { kind: "thought", text: "I need Tokyo's population, then double it. I'll search first." },
  { kind: "action", text: 'search("population of Tokyo")', tool: "🔍 search" },
  { kind: "observation", text: "Greater Tokyo population ≈ 14,000,000." },
  { kind: "thought", text: "Now I'll multiply 14,000,000 by 2 with the calculator." },
  { kind: "action", text: "calculator(14000000 * 2)", tool: "🧮 calculator" },
  { kind: "observation", text: "28000000" },
  { kind: "thought", text: "I have everything I need to answer." },
  { kind: "answer", text: "Roughly 28 million." },
];

const KIND_META: Record<Kind, { label: string; color: string }> = {
  thought: { label: "Thought", color: "#a855f7" },
  action: { label: "Action", color: "#06b6d4" },
  observation: { label: "Observation", color: "#f59e0b" },
  answer: { label: "Answer", color: "#10b981" },
};

export default function AgentsVisualizer() {
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setShown(0);
    for (let i = 1; i <= TRACE.length; i++) {
      setShown(i);
      await sleep(650);
    }
    setRunning(false);
  }, [running]);

  const activeTool = shown > 0 && TRACE[shown - 1]?.kind === "action" ? TRACE[shown - 1].tool : null;

  return (
    <Panel title="AI Agent — the ReAct Loop (Reason + Act)" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Run agent
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShown(0)} disabled={running}>
            Reset
          </Button>
          <span className="text-[11px] font-mono text-text-secondary">task: &quot;What is Tokyo&apos;s population × 2?&quot;</span>
        </div>

        {/* tools */}
        <div className="flex gap-2">
          {["🔍 search", "🧮 calculator"].map((t) => (
            <div
              key={t}
              className="px-2.5 py-1 rounded-md text-[11px] font-mono border transition-all"
              style={{
                borderColor: activeTool === t ? "#06b6d4" : "#374151",
                backgroundColor: activeTool === t ? "#06b6d418" : "#1a1a1a",
                color: activeTool === t ? "#06b6d4" : "#6b7280",
              }}
            >
              {t} {activeTool === t && <span className="text-[9px]">· calling…</span>}
            </div>
          ))}
          <span className="text-[10px] font-mono text-text-secondary self-center">available tools</span>
        </div>

        {/* trace */}
        <div className="rounded-lg border border-border bg-black/30 p-3 space-y-2 min-h-[200px]">
          <AnimatePresence>
            {TRACE.slice(0, shown).map((s, i) => {
              const m = KIND_META[s.kind];
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex gap-2 items-start"
                >
                  <span
                    className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase tracking-wide flex-shrink-0 mt-0.5"
                    style={{ backgroundColor: `${m.color}20`, color: m.color }}
                  >
                    {m.label}
                  </span>
                  <span className={`text-[12px] font-mono ${s.kind === "answer" ? "font-bold" : ""}`} style={{ color: s.kind === "answer" ? ACCENT : "#d1d5db" }}>
                    {s.text}
                  </span>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {shown === 0 && <span className="text-text-secondary/50 italic text-xs font-mono">Run the agent — watch it reason, call tools, observe results, and loop until it can answer…</span>}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          An agent is an LLM in a loop with tools. In the ReAct pattern it alternates Thought (reason about what to do), Action (call a tool via function calling), and Observation (read the result), repeating until it can give a final Answer. This lets a frozen model do things it can&apos;t alone — search the web, run code, query a database, call APIs. Multi-agent systems extend this with specialized agents (planner, researcher, critic) collaborating on a task.
        </p>
      </div>
    </Panel>
  );
}
