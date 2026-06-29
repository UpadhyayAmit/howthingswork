"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#a855f7";

type Phase = "RED" | "GREEN" | "REFACTOR";

interface Step {
  phase: Phase;
  note: string;
  tests: { label: string; pass: boolean }[];
  code: string;
}

const STEPS: Step[] = [
  {
    phase: "RED",
    note: "Write a failing test FIRST — it defines the next tiny requirement.",
    tests: [{ label: 'fizzbuzz(1) === "1"', pass: false }],
    code: `function fizzbuzz(n) {\n  // not implemented\n}`,
  },
  {
    phase: "GREEN",
    note: "Write the MINIMAL code to pass — no more.",
    tests: [{ label: 'fizzbuzz(1) === "1"', pass: true }],
    code: `function fizzbuzz(n) {\n  return String(n);\n}`,
  },
  {
    phase: "RED",
    note: "Add the next requirement as a new failing test.",
    tests: [
      { label: 'fizzbuzz(1) === "1"', pass: true },
      { label: 'fizzbuzz(3) === "Fizz"', pass: false },
    ],
    code: `function fizzbuzz(n) {\n  return String(n);\n}`,
  },
  {
    phase: "GREEN",
    note: "Minimal code to make it pass — keep older tests green too.",
    tests: [
      { label: 'fizzbuzz(1) === "1"', pass: true },
      { label: 'fizzbuzz(3) === "Fizz"', pass: true },
    ],
    code: `function fizzbuzz(n) {\n  if (n % 3 === 0) return "Fizz";\n  return String(n);\n}`,
  },
  {
    phase: "RED",
    note: "Drive out the FizzBuzz (÷15) case with a failing test.",
    tests: [
      { label: 'fizzbuzz(3) === "Fizz"', pass: true },
      { label: 'fizzbuzz(5) === "Buzz"', pass: true },
      { label: 'fizzbuzz(15) === "FizzBuzz"', pass: false },
    ],
    code: `function fizzbuzz(n) {\n  if (n % 3 === 0) return "Fizz";\n  if (n % 5 === 0) return "Buzz";\n  return String(n);\n}`,
  },
  {
    phase: "GREEN",
    note: "Make all tests pass.",
    tests: [
      { label: 'fizzbuzz(3) === "Fizz"', pass: true },
      { label: 'fizzbuzz(5) === "Buzz"', pass: true },
      { label: 'fizzbuzz(15) === "FizzBuzz"', pass: true },
    ],
    code: `function fizzbuzz(n) {\n  if (n % 15 === 0) return "FizzBuzz";\n  if (n % 3 === 0) return "Fizz";\n  if (n % 5 === 0) return "Buzz";\n  return String(n);\n}`,
  },
  {
    phase: "REFACTOR",
    note: "Improve the design with the tests as a safety net — they stay green.",
    tests: [
      { label: 'fizzbuzz(3) === "Fizz"', pass: true },
      { label: 'fizzbuzz(5) === "Buzz"', pass: true },
      { label: 'fizzbuzz(15) === "FizzBuzz"', pass: true },
    ],
    code: `function fizzbuzz(n) {\n  let s = "";\n  if (n % 3 === 0) s += "Fizz";\n  if (n % 5 === 0) s += "Buzz";\n  return s || String(n);\n}`,
  },
];

const PHASE_COLOR: Record<Phase, string> = { RED: "#ef4444", GREEN: "#22c55e", REFACTOR: "#a855f7" };

export default function TddVisualizer() {
  const [i, setI] = useState(0);
  const step = STEPS[i];

  return (
    <Panel title="Test-Driven Development — Red · Green · Refactor" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="secondary" size="sm" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>
            ← Back
          </Button>
          <Button variant="primary" size="sm" onClick={() => setI((x) => Math.min(STEPS.length - 1, x + 1))} disabled={i === STEPS.length - 1}>
            Next step →
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setI(0)}>
            Reset
          </Button>
          <span className="text-[11px] font-mono text-text-secondary">step {i + 1}/{STEPS.length}</span>
        </div>

        {/* phase wheel */}
        <div className="flex items-center justify-center gap-2">
          {(["RED", "GREEN", "REFACTOR"] as Phase[]).map((p, idx) => (
            <div key={p} className="flex items-center gap-2">
              <motion.div
                animate={step.phase === p ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                className="px-3 py-1.5 rounded-full text-xs font-mono font-bold border"
                style={{
                  borderColor: step.phase === p ? PHASE_COLOR[p] : "#374151",
                  backgroundColor: step.phase === p ? `${PHASE_COLOR[p]}20` : "transparent",
                  color: step.phase === p ? PHASE_COLOR[p] : "#6b7280",
                }}
              >
                {p}
              </motion.div>
              {idx < 2 && <span className="text-text-secondary/50">→</span>}
            </div>
          ))}
          <span className="text-text-secondary/50 ml-1">↻</span>
        </div>

        <p className="text-xs text-center font-mono" style={{ color: PHASE_COLOR[step.phase] }}>
          {step.note}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* tests */}
          <div className="rounded-lg border border-border bg-black/30 p-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">tests</div>
            <div className="space-y-1.5">
              <AnimatePresence>
                {step.tests.map((t) => (
                  <motion.div
                    key={t.label}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between rounded-md border px-2.5 py-1.5 font-mono text-[11px]"
                    style={{
                      borderColor: t.pass ? "#22c55e60" : "#ef444460",
                      backgroundColor: t.pass ? "#22c55e10" : "#ef444410",
                    }}
                  >
                    <span className="text-text-secondary">{t.label}</span>
                    <span style={{ color: t.pass ? "#22c55e" : "#ef4444" }}>{t.pass ? "✓" : "✗"}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* code */}
          <div className="rounded-lg border border-border bg-black/30 p-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">implementation</div>
            <AnimatePresence mode="wait">
              <motion.pre
                key={step.code}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-[11px] font-mono leading-relaxed text-[#d1d5db] whitespace-pre-wrap"
              >
                {step.code}
              </motion.pre>
            </AnimatePresence>
          </div>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          TDD inverts the usual order: write a failing test (RED), write just enough code to pass (GREEN), then improve the design while tests stay green (REFACTOR) — repeat in tiny cycles. The test is written first, so it specifies behavior and you never write code that isn't needed. The growing green suite is a safety net that makes refactoring fearless.
        </p>
      </div>
    </Panel>
  );
}
