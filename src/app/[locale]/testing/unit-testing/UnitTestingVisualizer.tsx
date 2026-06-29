"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#84cc16";

type Phase = "arrange" | "act" | "assert" | null;

export default function UnitTestingVisualizer() {
  const [bug, setBug] = useState(false);
  const [phase, setPhase] = useState<Phase>(null);
  const [result, setResult] = useState<{ pass: boolean; got: number } | null>(null);
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setResult(null);
    for (const p of ["arrange", "act", "assert"] as Phase[]) {
      setPhase(p);
      await sleep(650);
    }
    // discount(100, 0.2) should be 80; bug computes price - rate (99.8)
    const got = bug ? 100 - 0.2 : 100 - 100 * 0.2;
    setResult({ pass: got === 80, got });
    setPhase(null);
    setRunning(false);
  }, [bug, running]);

  const steps: { key: Phase; label: string; code: string }[] = [
    { key: "arrange", label: "Arrange", code: "const price = 100, rate = 0.2;   // set up inputs & SUT" },
    { key: "act", label: "Act", code: "const got = applyDiscount(price, rate);  // call ONE thing" },
    { key: "assert", label: "Assert", code: "expect(got).toBe(80);            // verify the outcome" },
  ];

  return (
    <Panel title="Anatomy of a Unit Test (Arrange–Act–Assert)" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Run test
          </Button>
          <button
            onClick={() => setBug((b) => !b)}
            disabled={running}
            className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
            style={{
              borderColor: bug ? "#ef4444" : "#374151",
              backgroundColor: bug ? "#ef444412" : "transparent",
              color: bug ? "#ef4444" : "#6b7280",
            }}
          >
            {bug ? "☑" : "☐"} inject bug (price − rate)
          </button>
        </div>

        {/* SUT */}
        <div className="rounded-lg border border-border bg-black/30 p-3 font-mono text-[11.5px]">
          <div className="text-[10px] uppercase tracking-widest text-text-secondary mb-1">system under test</div>
          <pre className="text-[#d1d5db]">{`function applyDiscount(price, rate) {
  return price - ${bug ? "rate" : "price * rate"};   ${bug ? "// 🐛 bug!" : "// correct"}
}`}</pre>
        </div>

        {/* AAA steps */}
        <div className="space-y-2">
          {steps.map((s) => {
            const isActive = phase === s.key;
            const isDone = result !== null || (phase && ["arrange", "act", "assert"].indexOf(phase) > ["arrange", "act", "assert"].indexOf(s.key as string));
            return (
              <motion.div
                key={s.key}
                animate={isActive ? { scale: [1, 1.01, 1] } : { scale: 1 }}
                className="rounded-lg border p-2.5"
                style={{
                  borderColor: isActive ? ACCENT : isDone ? `${ACCENT}40` : "#374151",
                  backgroundColor: isActive ? `${ACCENT}12` : "#1a1a1a",
                }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: `${ACCENT}20`, color: ACCENT }}>
                    {s.label}
                  </span>
                </div>
                <code className="text-[11px] font-mono text-text-secondary">{s.code}</code>
              </motion.div>
            );
          })}
        </div>

        {/* result */}
        <div className="h-9">
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg border px-3 py-2 text-sm font-mono"
              style={{
                borderColor: result.pass ? "#22c55e" : "#ef4444",
                backgroundColor: result.pass ? "#22c55e12" : "#ef444412",
                color: result.pass ? "#22c55e" : "#ef4444",
              }}
            >
              {result.pass ? "✓ PASS — expected 80, got 80" : `✗ FAIL — expected 80, got ${result.got}`}
            </motion.div>
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          A unit test verifies one small piece of logic in isolation, fast and deterministically. The Arrange-Act-Assert structure keeps it readable: set up inputs, call exactly one thing, assert the outcome. Inject the bug and the test goes red — that red is the test doing its job, catching the regression before it ships.
        </p>
      </div>
    </Panel>
  );
}
