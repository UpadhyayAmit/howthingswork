"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#84cc16";

const STEPS = [
  { label: "Boot test host", detail: "WebApplicationFactory spins up the REAL app — DI, middleware, routing — in-memory", target: "host" },
  { label: "Override services", detail: "Swap the real database for an in-memory / containerized test DB", target: "db" },
  { label: "Seed data", detail: "Insert known fixtures so assertions are deterministic", target: "db" },
  { label: "Send HTTP request", detail: "POST /api/orders through the real pipeline (no mocking the framework)", target: "host" },
  { label: "Assert response + state", detail: "Expect 201 Created AND verify the row was actually persisted", target: "db" },
];

export default function IntegrationTestVisualizer() {
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState(false);
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setDone(false);
    for (let i = 0; i < STEPS.length; i++) {
      setStep(i);
      await sleep(750);
    }
    setStep(-1);
    setDone(true);
    setRunning(false);
  }, [running]);

  const hostActive = step >= 0 && STEPS[step]?.target === "host";
  const dbActive = step >= 0 && STEPS[step]?.target === "db";

  return (
    <Panel title="ASP.NET Integration Test (WebApplicationFactory)" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Run integration test
          </Button>
          {done && <span className="text-xs font-mono text-green-400">✓ test passed — real components verified together</span>}
        </div>

        {/* test boundary */}
        <div className="rounded-xl border-2 border-dashed p-4" style={{ borderColor: `${ACCENT}50` }}>
          <div className="text-[10px] font-mono uppercase tracking-widest mb-3" style={{ color: ACCENT }}>
            in-process test host (real wiring)
          </div>
          <div className="flex items-center justify-center gap-3">
            <Box label="HttpClient" sub="test sends real requests" color="#3b82f6" active={hostActive} />
            <span className="text-text-secondary">→</span>
            <Box label="App Pipeline" sub="middleware · routing · controllers · services" color={ACCENT} active={hostActive} wide />
            <span className="text-text-secondary">→</span>
            <Box label="Test DB" sub="in-memory / Testcontainers" color="#a855f7" active={dbActive} />
          </div>
        </div>

        {/* steps */}
        <div className="space-y-1.5">
          {STEPS.map((s, i) => {
            const active = step === i;
            const complete = done || step > i;
            return (
              <motion.div
                key={i}
                animate={active ? { scale: [1, 1.01, 1] } : { scale: 1 }}
                className="flex items-start gap-3 rounded-lg border p-2.5"
                style={{
                  borderColor: active ? ACCENT : complete ? `${ACCENT}40` : "#374151",
                  backgroundColor: active ? `${ACCENT}12` : "#1a1a1a",
                }}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold flex-shrink-0"
                  style={{ backgroundColor: complete ? "#22c55e" : `${ACCENT}25`, color: complete ? "#000" : ACCENT }}
                >
                  {complete ? "✓" : i + 1}
                </span>
                <div>
                  <div className="text-xs font-mono font-semibold text-text-primary">{s.label}</div>
                  <div className="text-[11px] font-mono text-text-secondary">{s.detail}</div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          An integration test verifies that components work together through the real framework — actual routing, middleware, model binding, and a real (test) database. WebApplicationFactory boots your app in-process so the test sends genuine HTTP requests. Slower than unit tests, but it catches the wiring, serialization, and SQL bugs that unit tests (which mock everything) can't.
        </p>
      </div>
    </Panel>
  );
}

function Box({ label, sub, color, active, wide }: { label: string; sub: string; color: string; active: boolean; wide?: boolean }) {
  return (
    <motion.div
      animate={active ? { scale: [1, 1.05, 1] } : { scale: 1 }}
      className={`rounded-lg border px-2.5 py-2 text-center ${wide ? "max-w-[180px]" : ""}`}
      style={{ borderColor: active ? color : "#374151", backgroundColor: active ? `${color}18` : "#1a1a1a" }}
    >
      <div className="text-[11px] font-mono font-bold" style={{ color }}>
        {label}
      </div>
      <div className="text-[8px] font-mono text-text-secondary mt-0.5">{sub}</div>
    </motion.div>
  );
}
