"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#06b6d4";

export default function JestRtlVisualizer() {
  const [count, setCount] = useState(0);
  const [broken, setBroken] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const [running, setRunning] = useState(false);

  const userClick = () => {
    if (!broken) setCount((c) => c + 1);
  };

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setResult(null);
    setCount(0);
    const out: string[] = [];
    const push = (s: string) => {
      out.push(s);
      setLog([...out]);
    };
    push("render(<Counter />)");
    await sleep(450);
    push("const btn = screen.getByRole('button', { name: /increment/i })");
    await sleep(500);
    let c = 0;
    for (let i = 0; i < 3; i++) {
      push("await userEvent.click(btn)");
      if (!broken) {
        c++;
        setCount(c);
      }
      await sleep(450);
    }
    push(`expect(screen.getByText('Count: 3')).toBeInTheDocument()`);
    await sleep(400);
    const pass = c === 3;
    setResult(pass);
    push(pass ? "✓ PASS — UI updated as a user would see it" : "✗ FAIL — found 'Count: 0', expected 'Count: 3'");
    setRunning(false);
  }, [broken, running]);

  return (
    <Panel title="Jest + React Testing Library" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Run component test
          </Button>
          <button
            onClick={() => setBroken((b) => !b)}
            disabled={running}
            className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
            style={{
              borderColor: broken ? "#ef4444" : "#374151",
              backgroundColor: broken ? "#ef444412" : "transparent",
              color: broken ? "#ef4444" : "#6b7280",
            }}
          >
            {broken ? "☑" : "☐"} break onClick handler
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* rendered component */}
          <div className="rounded-lg border border-border bg-black/30 p-4 flex flex-col items-center justify-center gap-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">rendered &lt;Counter /&gt;</div>
            <motion.div key={count} initial={{ scale: 1.2 }} animate={{ scale: 1 }} className="text-2xl font-mono font-bold" style={{ color: ACCENT }}>
              Count: {count}
            </motion.div>
            <button
              onClick={userClick}
              className="px-3 py-1.5 rounded-md text-xs font-mono border"
              style={{ borderColor: ACCENT, color: ACCENT, backgroundColor: `${ACCENT}12` }}
            >
              Increment
            </button>
            <div className="text-[9px] font-mono text-text-secondary">(you can click it too — it's a real component)</div>
          </div>

          {/* test log */}
          <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-[11px] min-h-[160px]">
            <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Jest Run</div>
            {log.length === 0 ? (
              <span className="text-text-secondary/50 italic">Run the test — it queries by accessible role, clicks like a user, and asserts what the screen shows…</span>
            ) : (
              log.map((line, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={line.includes("✓") ? "text-green-400" : line.includes("✗") ? "text-red-400" : "text-cyan-300"}
                >
                  {line}
                </motion.div>
              ))
            )}
          </div>
        </div>

        {result !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-lg border px-3 py-2 text-sm font-mono"
            style={{
              borderColor: result ? "#22c55e" : "#ef4444",
              backgroundColor: result ? "#22c55e12" : "#ef444412",
              color: result ? "#22c55e" : "#ef4444",
            }}
          >
            {result ? "PASS · 1 test" : "FAIL · 1 test — the broken handler is caught"}
          </motion.div>
        )}

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          React Testing Library tests components the way users experience them: query by accessible role/label/text, interact via userEvent, and assert on what's rendered — not on internal state or props. This makes tests resilient to refactors and doubles as an accessibility check. Break the click handler and the test catches it, because the visible outcome never changes.
        </p>
      </div>
    </Panel>
  );
}
