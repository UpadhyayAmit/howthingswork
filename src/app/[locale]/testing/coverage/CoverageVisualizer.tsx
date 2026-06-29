"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#a855f7";

// each line lists which test ids execute it
const LINES: { code: string; tests: string[] }[] = [
  { code: "function applyFee(amount, isMember) {", tests: ["t1", "t2"] },
  { code: "  let fee = 0;", tests: ["t1", "t2"] },
  { code: "  if (isMember) {", tests: ["t1", "t2"] },
  { code: "    fee = amount * 0.01;   // member branch", tests: ["t1"] },
  { code: "  } else {", tests: ["t1", "t2"] },
  { code: "    fee = amount * 0.05;   // non-member branch", tests: ["t2"] },
  { code: "  }", tests: ["t1", "t2"] },
  { code: "  return amount + fee;", tests: ["t1", "t2"] },
  { code: "}", tests: ["t1", "t2"] },
];

const TESTS = [
  { id: "t1", label: "applyFee(100, true) → member" },
  { id: "t2", label: "applyFee(100, false) → non-member" },
];

export default function CoverageVisualizer() {
  const [on, setOn] = useState<Record<string, boolean>>({ t1: true, t2: false });

  const active = Object.entries(on).filter(([, v]) => v).map(([k]) => k);
  const coveredLines = LINES.filter((l) => l.tests.some((t) => active.includes(t))).length;
  const linePct = Math.round((coveredLines / LINES.length) * 100);
  // 2 branches: isMember true (t1) and false (t2)
  const branchTrue = active.includes("t1");
  const branchFalse = active.includes("t2");
  const branchPct = Math.round(((Number(branchTrue) + Number(branchFalse)) / 2) * 100);

  return (
    <Panel title="Coverage: Lines vs Branches (and the Trap)" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {TESTS.map((t) => (
            <button
              key={t.id}
              onClick={() => setOn((o) => ({ ...o, [t.id]: !o[t.id] }))}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-mono border transition-all"
              style={{
                borderColor: on[t.id] ? ACCENT : "#374151",
                backgroundColor: on[t.id] ? `${ACCENT}18` : "transparent",
                color: on[t.id] ? ACCENT : "#9ca3af",
              }}
            >
              {on[t.id] ? "☑" : "☐"} {t.label}
            </button>
          ))}
        </div>

        {/* code with coverage gutters */}
        <div className="rounded-lg border border-border bg-black/30 p-3 font-mono text-[11.5px]">
          {LINES.map((l, i) => {
            const covered = l.tests.some((t) => active.includes(t));
            return (
              <div key={i} className="flex items-stretch">
                <span
                  className="w-1.5 mr-2 rounded"
                  style={{ backgroundColor: covered ? "#22c55e" : "#ef4444" }}
                  title={covered ? "covered" : "NOT covered"}
                />
                <code style={{ color: covered ? "#d1d5db" : "#6b7280" }}>{l.code}</code>
              </div>
            );
          })}
        </div>

        {/* metrics */}
        <div className="grid grid-cols-2 gap-3">
          <Metric label="Line coverage" pct={linePct} />
          <Metric label="Branch coverage" pct={branchPct} />
        </div>

        {/* interpretation */}
        <motion.div
          key={`${branchTrue}-${branchFalse}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border px-3 py-2 text-xs font-mono"
          style={{
            borderColor: active.length === 0 ? "#ef444460" : branchPct === 100 ? "#eab30860" : "#eab30860",
            backgroundColor: "#1a1a1a",
            color: "#d1d5db",
          }}
        >
          {active.length === 0
            ? "No tests selected — 0% coverage, every branch unverified."
            : branchPct < 100
            ? `⚠ ${linePct}% lines but only ${branchPct}% branches — the un-taken branch is untested. A bug there would ship undetected.`
            : "✓ 100% line AND branch coverage — yet a bug for amount < 0 (no test asserts it) would STILL slip through. Coverage measures execution, not correctness."}
        </motion.div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Line coverage counts which lines ran; branch coverage counts which decision outcomes ran — and it's stricter. Select only the first test: you get high line coverage but the else branch is never exercised. Even at 100% branch coverage, coverage only proves code executed, not that you asserted the right thing — chasing a coverage number is not the same as testing well.
        </p>
      </div>
    </Panel>
  );
}

function Metric({ label, pct }: { label: string; pct: number }) {
  const color = pct >= 100 ? "#22c55e" : pct >= 70 ? "#eab308" : "#ef4444";
  return (
    <div className="rounded-lg border border-border bg-surface/40 p-3">
      <div className="flex justify-between text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-1.5">
        <span>{label}</span>
        <span style={{ color }}>{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-black/40 overflow-hidden">
        <motion.div className="h-full rounded-full" style={{ backgroundColor: color }} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
      </div>
    </div>
  );
}
