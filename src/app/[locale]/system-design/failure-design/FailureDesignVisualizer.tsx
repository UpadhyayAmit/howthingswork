"use client";

import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#ec4899";
const THRESHOLD = 3; // consecutive failures to trip
const COOLDOWN = 3000; // ms before half-open trial

type State = "closed" | "open" | "half-open";

const STATE_META: Record<State, { label: string; color: string; desc: string }> = {
  closed: { label: "CLOSED", color: "#22c55e", desc: "calls flow through normally" },
  open: { label: "OPEN", color: "#ef4444", desc: "fast-fail with fallback, dependency spared" },
  "half-open": { label: "HALF-OPEN", color: "#eab308", desc: "one trial call to test recovery" },
};

export default function FailureDesignVisualizer() {
  const [state, setState] = useState<State>("closed");
  const [depHealthy, setDepHealthy] = useState(true);
  const [failures, setFailures] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const openedAt = useRef(0);
  const stateRef = useRef<State>("closed");
  const failRef = useRef(0);
  const depRef = useRef(true);
  depRef.current = depHealthy;

  const setStateBoth = (s: State) => {
    stateRef.current = s;
    setState(s);
  };
  const setFailBoth = (n: number) => {
    failRef.current = n;
    setFailures(n);
  };

  const push = (line: string) => setLog((l) => [line, ...l].slice(0, 7));

  const reset = useCallback(() => {
    setStateBoth("closed");
    setFailBoth(0);
    setLog([]);
    openedAt.current = 0;
  }, []);

  const call = useCallback(async () => {
    if (busy) return;
    setBusy(true);

    // If OPEN, check cooldown → maybe move to half-open
    if (stateRef.current === "open") {
      if (Date.now() - openedAt.current >= COOLDOWN) {
        setStateBoth("half-open");
        push("⏱ cooldown elapsed → HALF-OPEN: allowing one trial call");
        await sleep(500);
      } else {
        const left = Math.ceil((COOLDOWN - (Date.now() - openedAt.current)) / 1000);
        push(`⚡ breaker OPEN → fast-fail, served fallback (retry in ~${left}s)`);
        setBusy(false);
        return;
      }
    }

    // Make the call
    push("→ calling payment-service…");
    await sleep(600);
    const ok = depRef.current;

    if (ok) {
      if (stateRef.current === "half-open") {
        setStateBoth("closed");
        setFailBoth(0);
        push("✓ trial succeeded → breaker CLOSED, traffic restored");
      } else {
        setFailBoth(0);
        push("✓ 200 OK from payment-service");
      }
    } else {
      if (stateRef.current === "half-open") {
        setStateBoth("open");
        openedAt.current = Date.now();
        push("✗ trial failed → back to OPEN for another cooldown");
      } else {
        const f = failRef.current + 1;
        setFailBoth(f);
        if (f >= THRESHOLD) {
          setStateBoth("open");
          openedAt.current = Date.now();
          push(`✗ failure ${f}/${THRESHOLD} → threshold hit, breaker TRIPS to OPEN`);
        } else {
          push(`✗ call failed (${f}/${THRESHOLD} consecutive) — retried, still counting`);
        }
      }
    }
    setBusy(false);
  }, [busy]);

  const meta = STATE_META[state];

  return (
    <Panel title="Circuit Breaker State Machine" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={call} disabled={busy}>
            ▶ Call dependency
          </Button>
          <button
            onClick={() => setDepHealthy((h) => !h)}
            className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
            style={{
              borderColor: depHealthy ? "#22c55e60" : "#ef444460",
              color: depHealthy ? "#22c55e" : "#ef4444",
              backgroundColor: depHealthy ? "#22c55e12" : "#ef444412",
            }}
          >
            payment-service: {depHealthy ? "● healthy" : "✗ failing"}
          </button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
        </div>

        {/* State machine */}
        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="grid grid-cols-3 gap-2 mb-4">
            {(["closed", "open", "half-open"] as State[]).map((s) => {
              const m = STATE_META[s];
              const isCur = state === s;
              return (
                <motion.div
                  key={s}
                  animate={isCur ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                  className="rounded-lg border p-2.5 text-center"
                  style={{
                    borderColor: isCur ? m.color : "#374151",
                    backgroundColor: isCur ? `${m.color}18` : "#1a1a1a",
                  }}
                >
                  <div className="text-xs font-mono font-bold" style={{ color: isCur ? m.color : "#6b7280" }}>
                    {m.label}
                  </div>
                  <div className="text-[9px] font-mono text-text-secondary mt-1 leading-tight">{m.desc}</div>
                </motion.div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-3">
            <div className="text-center">
              <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">Current</div>
              <div className="text-lg font-mono font-bold" style={{ color: meta.color }}>
                {meta.label}
              </div>
            </div>
            <div className="h-8 w-px bg-border" />
            <div className="text-center">
              <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">Failures</div>
              <div className="text-lg font-mono font-bold" style={{ color: failures >= THRESHOLD ? "#ef4444" : "#e5e7eb" }}>
                {failures}/{THRESHOLD}
              </div>
            </div>
          </div>
        </div>

        {/* Log */}
        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[130px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Call Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">
              Set the dependency to "failing", then call it {THRESHOLD}× to trip the breaker. Flip it back to healthy and wait ~{COOLDOWN / 1000}s for the half-open trial…
            </span>
          ) : (
            log.map((line, i) => (
              <div
                key={i}
                className={
                  line.startsWith("✓")
                    ? "text-green-400"
                    : line.startsWith("✗")
                    ? "text-red-400"
                    : line.startsWith("⚡")
                    ? "text-pink-400"
                    : line.startsWith("⏱")
                    ? "text-yellow-400"
                    : "text-text-secondary"
                }
              >
                {line}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          A circuit breaker stops a failing dependency from dragging down the whole system. After {THRESHOLD} consecutive failures it OPENS and fast-fails with a fallback — no more piling requests onto a struggling service. After a cooldown it goes HALF-OPEN and lets one trial through: success closes it, failure re-opens it. This is how you "design for failure" instead of cascading it.
        </p>
      </div>
    </Panel>
  );
}
