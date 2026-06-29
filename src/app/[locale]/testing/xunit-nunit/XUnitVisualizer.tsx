"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#06b6d4";

// [Theory] IsLeapYear(year) — each row becomes a SEPARATE test case
const CASES = [
  { year: 2024, expected: true },
  { year: 1900, expected: false }, // divisible by 100 but not 400
  { year: 2000, expected: true }, // divisible by 400
  { year: 2023, expected: false },
];

function isLeap(y: number) {
  return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
}

type Mode = "xunit" | "nunit";

export default function XUnitVisualizer() {
  const [mode, setMode] = useState<Mode>("xunit");
  const [results, setResults] = useState<(boolean | null)[]>(CASES.map(() => null));
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setResults(CASES.map(() => null));
    for (let i = 0; i < CASES.length; i++) {
      await sleep(420);
      const pass = isLeap(CASES[i].year) === CASES[i].expected;
      setResults((r) => r.map((x, idx) => (idx === i ? pass : x)));
    }
    setRunning(false);
  }, [running]);

  const lifecycle =
    mode === "xunit"
      ? ["new TestClass()  // fresh instance PER test (isolation by default)", "[Fact]/[Theory] method runs", "Dispose()  // teardown after each test", "IClassFixture<T> → shared context across the class"]
      : ["[OneTimeSetUp]  // once per fixture", "[SetUp]  // before EACH test", "[Test]/[TestCase] runs (ONE shared instance)", "[TearDown] after each · [OneTimeTearDown] at end"];

  return (
    <Panel title="xUnit / NUnit — Parameterized Tests & Lifecycle" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {(["xunit", "nunit"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              disabled={running}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: mode === m ? ACCENT : "#374151",
                backgroundColor: mode === m ? `${ACCENT}20` : "transparent",
                color: mode === m ? ACCENT : "#9ca3af",
              }}
            >
              {m === "xunit" ? "xUnit" : "NUnit"}
            </button>
          ))}
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Run theory
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* parameterized cases */}
          <div className="rounded-lg border border-border bg-black/30 p-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">
              {mode === "xunit" ? "[Theory] + [InlineData]" : "[TestCase]"} → IsLeapYear(year)
            </div>
            <div className="space-y-1.5">
              {CASES.map((c, i) => {
                const r = results[i];
                return (
                  <motion.div
                    key={c.year}
                    animate={r !== null ? { scale: [1, 1.02, 1] } : {}}
                    className="flex items-center justify-between rounded-md border px-2.5 py-1.5 font-mono text-[11px]"
                    style={{
                      borderColor: r === null ? "#374151" : r ? "#22c55e60" : "#ef444460",
                      backgroundColor: r === null ? "#1a1a1a" : r ? "#22c55e10" : "#ef444410",
                    }}
                  >
                    <span className="text-text-secondary">
                      {mode === "xunit" ? `[InlineData(${c.year}, ${c.expected})]` : `[TestCase(${c.year}, ${c.expected})]`}
                    </span>
                    <span style={{ color: r === null ? "#6b7280" : r ? "#22c55e" : "#ef4444" }}>
                      {r === null ? "…" : r ? "✓ pass" : "✗ fail"}
                    </span>
                  </motion.div>
                );
              })}
            </div>
            <div className="text-[10px] font-mono text-text-secondary mt-2">
              one test method → {CASES.length} independent test cases in the runner
            </div>
          </div>

          {/* lifecycle */}
          <div className="rounded-lg border border-border bg-black/30 p-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">
              {mode === "xunit" ? "xUnit" : "NUnit"} test lifecycle
            </div>
            <div className="space-y-1.5">
              {lifecycle.map((step, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <span className="text-[10px] font-mono mt-0.5" style={{ color: ACCENT }}>
                    {i + 1}
                  </span>
                  <code className="text-[11px] font-mono text-text-secondary">{step}</code>
                </div>
              ))}
            </div>
            <div className="text-[10px] font-mono mt-2" style={{ color: ACCENT }}>
              {mode === "xunit" ? "→ isolation by default (new instance per test)" : "→ shared instance; rely on SetUp/TearDown"}
            </div>
          </div>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Data-driven tests run the same logic over many inputs as separate, individually-reported cases — great for covering edge cases (notice 1900 is NOT a leap year but 2000 is). The big lifecycle difference: xUnit creates a fresh class instance per test for isolation, while NUnit reuses one instance and leans on [SetUp]/[TearDown]. Knowing this prevents subtle shared-state bugs in fixtures.
        </p>
      </div>
    </Panel>
  );
}
