"use client";

import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#f59e0b";
const TRIP_AT = 3;

type Dep = "healthy" | "slow" | "failing";

const POLICIES = ["Bulkhead", "Timeout", "Retry", "Circuit Breaker", "Fallback"];

export default function ResilienceVisualizer() {
  const [dep, setDep] = useState<Dep>("healthy");
  const [activePolicy, setActivePolicy] = useState<string | null>(null);
  const [breakerOpen, setBreakerOpen] = useState(false);
  const [failures, setFailures] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const failRef = useRef(0);
  const openRef = useRef(false);

  const setFail = (n: number) => {
    failRef.current = n;
    setFailures(n);
  };
  const setOpen = (b: boolean) => {
    openRef.current = b;
    setBreakerOpen(b);
  };

  const reset = () => {
    setFail(0);
    setOpen(false);
    setLog([]);
    setActivePolicy(null);
  };

  const send = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    const out: string[] = ["→ recommendation-service.get()"];
    setLog([...out]);

    setActivePolicy("Bulkhead");
    out.push("  [Bulkhead] acquired 1 of 4 isolated slots (other deps unaffected)");
    setLog([...out]);
    await sleep(420);

    // Circuit breaker check first (it's the gate)
    if (openRef.current) {
      setActivePolicy("Circuit Breaker");
      out.push("  [Circuit Breaker] OPEN → fast-fail, skip the call entirely");
      setLog([...out]);
      await sleep(450);
      setActivePolicy("Fallback");
      out.push("  [Fallback] served cached/default recommendations ✓");
      setLog([...out]);
      setActivePolicy(null);
      setBusy(false);
      return;
    }

    setActivePolicy("Timeout");
    out.push("  [Timeout] 2s budget started");
    setLog([...out]);
    await sleep(380);

    let ok = false;
    setActivePolicy("Retry");
    for (let attempt = 1; attempt <= 3; attempt++) {
      out.push(`  [Retry] attempt ${attempt}/3 → call dependency…`);
      setLog([...out]);
      await sleep(420);
      if (dep === "healthy") {
        out.push("     ✓ 200 OK in 80ms");
        ok = true;
        break;
      } else if (dep === "slow") {
        out.push("     ✗ exceeded 2s timeout — abandon attempt");
        setLog([...out]);
        await sleep(300);
      } else {
        out.push("     ✗ 503 error from dependency");
        setLog([...out]);
        await sleep(300);
      }
    }

    if (ok) {
      setFail(0);
      out.push("✓ success → breaker failure count reset to 0");
      setLog([...out]);
    } else {
      const f = failRef.current + 1;
      setFail(f);
      setActivePolicy("Circuit Breaker");
      if (f >= TRIP_AT) {
        setOpen(true);
        out.push(`  [Circuit Breaker] ${f}/${TRIP_AT} failures → TRIP to OPEN (protect the dependency)`);
      } else {
        out.push(`  [Circuit Breaker] recorded failure ${f}/${TRIP_AT}`);
      }
      setLog([...out]);
      await sleep(420);
      setActivePolicy("Fallback");
      out.push("  [Fallback] served cached/default recommendations ✓ (degraded, not down)");
      setLog([...out]);
    }
    setActivePolicy(null);
    setBusy(false);
  }, [dep, busy]);

  return (
    <Panel title="Resilience Policy Pipeline (Polly-style)" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-mono text-text-secondary mr-1">Dependency:</span>
          {(["healthy", "slow", "failing"] as Dep[]).map((d) => (
            <button
              key={d}
              onClick={() => setDep(d)}
              disabled={busy}
              className="px-2.5 py-1 rounded-md text-xs font-mono border transition-all capitalize"
              style={{
                borderColor: dep === d ? ACCENT : "#374151",
                backgroundColor: dep === d ? `${ACCENT}20` : "transparent",
                color: dep === d ? ACCENT : "#9ca3af",
              }}
            >
              {d}
            </button>
          ))}
          <Button variant="primary" size="sm" onClick={send} disabled={busy}>
            ▶ Send request
          </Button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
        </div>

        {/* policy pipeline */}
        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-between gap-1 overflow-x-auto">
            {POLICIES.map((p, i) => (
              <div key={p} className="flex items-center gap-1 flex-shrink-0">
                <motion.div
                  animate={activePolicy === p ? { scale: [1, 1.07, 1] } : { scale: 1 }}
                  className="rounded-lg border px-2.5 py-2 text-center"
                  style={{
                    borderColor:
                      activePolicy === p ? ACCENT : p === "Circuit Breaker" && breakerOpen ? "#ef4444" : "#374151",
                    backgroundColor:
                      activePolicy === p ? `${ACCENT}18` : p === "Circuit Breaker" && breakerOpen ? "#ef444412" : "#1a1a1a",
                  }}
                >
                  <div className="text-[10px] font-mono" style={{ color: activePolicy === p ? ACCENT : "#9ca3af" }}>
                    {p}
                  </div>
                  {p === "Circuit Breaker" && (
                    <div className="text-[8px] font-mono mt-0.5" style={{ color: breakerOpen ? "#ef4444" : "#22c55e" }}>
                      {breakerOpen ? "OPEN" : `${failures}/${TRIP_AT}`}
                    </div>
                  )}
                </motion.div>
                {i < POLICIES.length - 1 && <span className="text-text-secondary/50 text-xs">→</span>}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[150px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Pipeline Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">
              Set the dependency to "failing" and send 3× — watch the breaker trip and start fast-failing to the fallback…
            </span>
          ) : (
            log.map((line, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className={
                  line.startsWith("✓") || line.includes("✓")
                    ? "text-green-400"
                    : line.includes("✗") || line.includes("TRIP") || line.includes("OPEN")
                    ? "text-red-400"
                    : line.startsWith("→")
                    ? "text-amber-300 font-bold"
                    : "text-text-secondary"
                }
              >
                {line}
              </motion.div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Resilience is layered policies, not one trick. The Bulkhead isolates this dependency's threads so it can't starve others; the Timeout bounds the wait; Retry handles transient blips; the Circuit Breaker trips after repeated failures to stop hammering a sick service; and the Fallback degrades gracefully instead of erroring. Set the dependency "failing" and send a few times to watch the breaker open.
        </p>
      </div>
    </Panel>
  );
}
