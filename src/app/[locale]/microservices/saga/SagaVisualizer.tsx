"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

const STEPS = [
  { name: "Reserve Payment", service: "Payments", compensate: "Refund Payment" },
  { name: "Reserve Inventory", service: "Inventory", compensate: "Release Inventory" },
  { name: "Arrange Shipping", service: "Shipping", compensate: "Cancel Shipping" },
];

type Mode = "orchestration" | "choreography";
type StepState = "idle" | "running" | "done" | "failed" | "compensated";

export default function SagaVisualizer() {
  const [mode, setMode] = useState<Mode>("orchestration");
  const [failAt, setFailAt] = useState(1); // index, or -1 for none
  const [states, setStates] = useState<StepState[]>(["idle", "idle", "idle"]);
  const [log, setLog] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<"committed" | "rolledback" | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = useCallback(() => {
    setStates(["idle", "idle", "idle"]);
    setLog([]);
    setOutcome(null);
  }, []);

  const setStep = (i: number, s: StepState) =>
    setStates((prev) => prev.map((x, idx) => (idx === i ? s : x)));

  const run = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    reset();
    await sleep(150);
    const out: string[] = [
      mode === "orchestration"
        ? "Orchestrator starts the Place-Order saga"
        : "OrderCreated event published — choreography begins",
    ];
    setLog([...out]);

    const completed: number[] = [];
    let failed = false;

    for (let i = 0; i < STEPS.length; i++) {
      setStep(i, "running");
      out.push(
        mode === "orchestration"
          ? `→ Orchestrator commands ${STEPS[i].service}: ${STEPS[i].name}`
          : `→ ${STEPS[i].service} reacts to event: ${STEPS[i].name}`
      );
      setLog([...out]);
      await sleep(600);

      if (i === failAt) {
        setStep(i, "failed");
        out.push(`   ✗ ${STEPS[i].service} FAILED — ${STEPS[i].name} could not complete`);
        setLog([...out]);
        failed = true;
        await sleep(600);
        break;
      }
      setStep(i, "done");
      completed.push(i);
      out.push(`   ✓ ${STEPS[i].service}: ${STEPS[i].name} committed locally`);
      setLog([...out]);
      await sleep(300);
    }

    if (failed) {
      out.push("↩ Rolling back via COMPENSATING transactions (reverse order):");
      setLog([...out]);
      await sleep(400);
      for (let k = completed.length - 1; k >= 0; k--) {
        const i = completed[k];
        setStep(i, "compensated");
        out.push(`   ⟲ ${STEPS[i].service}: ${STEPS[i].compensate}`);
        setLog([...out]);
        await sleep(550);
      }
      out.push("✗ Saga rolled back — no partial state left behind");
      setOutcome("rolledback");
    } else {
      out.push("✓ Saga committed — all steps succeeded");
      setOutcome("committed");
    }
    setLog([...out]);
    setBusy(false);
  }, [mode, failAt, busy, reset]);

  const stateColor: Record<StepState, string> = {
    idle: "#374151",
    running: ACCENT,
    done: "#22c55e",
    failed: "#ef4444",
    compensated: "#f59e0b",
  };

  return (
    <Panel title="Saga — Distributed Transaction with Compensation" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {(["orchestration", "choreography"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                reset();
              }}
              disabled={busy}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all capitalize"
              style={{
                borderColor: mode === m ? ACCENT : "#374151",
                backgroundColor: mode === m ? `${ACCENT}20` : "transparent",
                color: mode === m ? ACCENT : "#9ca3af",
              }}
            >
              {m}
            </button>
          ))}
          <Button variant="primary" size="sm" onClick={run} disabled={busy}>
            ▶ Run saga
          </Button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-mono text-text-secondary">Inject failure at:</span>
          {STEPS.map((s, i) => (
            <button
              key={i}
              onClick={() => setFailAt(i)}
              disabled={busy}
              className="px-2 py-0.5 rounded text-[11px] font-mono border"
              style={{ borderColor: failAt === i ? "#ef4444" : "#374151", color: failAt === i ? "#ef4444" : "#6b7280" }}
            >
              {s.service}
            </button>
          ))}
          <button
            onClick={() => setFailAt(-1)}
            disabled={busy}
            className="px-2 py-0.5 rounded text-[11px] font-mono border"
            style={{ borderColor: failAt === -1 ? "#22c55e" : "#374151", color: failAt === -1 ? "#22c55e" : "#6b7280" }}
          >
            none (happy path)
          </button>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-between gap-1">
            {STEPS.map((s, i) => (
              <div key={i} className="flex items-center gap-1 flex-1">
                <motion.div
                  animate={states[i] === "running" ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                  className="flex-1 rounded-lg border p-2 text-center"
                  style={{ borderColor: stateColor[states[i]], backgroundColor: `${stateColor[states[i]]}14` }}
                >
                  <div className="text-[11px] font-mono font-semibold text-text-primary">{s.service}</div>
                  <div className="text-[9px] font-mono mt-0.5" style={{ color: stateColor[states[i]] }}>
                    {states[i] === "idle"
                      ? s.name
                      : states[i] === "done"
                      ? "✓ committed"
                      : states[i] === "failed"
                      ? "✗ failed"
                      : states[i] === "compensated"
                      ? "⟲ " + s.compensate
                      : "running…"}
                  </div>
                </motion.div>
                {i < STEPS.length - 1 && <span className="text-text-secondary/40 text-xs">→</span>}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[150px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">
            Saga Log {outcome && <span style={{ color: outcome === "committed" ? "#22c55e" : "#ef4444" }}>· {outcome}</span>}
          </div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">Run the saga (try failing at Inventory) — completed steps are undone by compensating transactions in reverse…</span>
          ) : (
            log.map((line, i) => (
              <div
                key={i}
                className={
                  line.includes("✓")
                    ? "text-green-400"
                    : line.includes("✗")
                    ? "text-red-400"
                    : line.includes("⟲") || line.startsWith("↩")
                    ? "text-amber-400"
                    : line.startsWith("→")
                    ? "text-purple-300"
                    : "text-text-secondary"
                }
              >
                {line}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          You can't hold one ACID transaction across services. A saga is a sequence of local transactions; if any step fails, previously-completed steps are undone by compensating transactions (refund, release, cancel) — eventual consistency instead of atomic rollback. Orchestration uses a central coordinator that commands each step; choreography has services react to each other's events with no central brain.
        </p>
      </div>
    </Panel>
  );
}
