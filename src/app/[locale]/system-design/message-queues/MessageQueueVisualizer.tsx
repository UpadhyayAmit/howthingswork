"use client";

import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#10b981";
const MAX_RETRIES = 3;

interface Msg {
  id: number;
  retries: number;
}

export default function MessageQueueVisualizer() {
  const [queue, setQueue] = useState<Msg[]>([]);
  const [inFlight, setInFlight] = useState<Msg | null>(null);
  const [dlq, setDlq] = useState<Msg[]>([]);
  const [processed, setProcessed] = useState(0);
  const [flaky, setFlaky] = useState(false);
  const [phase, setPhase] = useState("");
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);

  const reset = useCallback(() => {
    setQueue([]);
    setInFlight(null);
    setDlq([]);
    setProcessed(0);
    setPhase("");
    nextId.current = 1;
  }, []);

  const publish = useCallback(() => {
    const m = { id: nextId.current++, retries: 0 };
    setQueue((q) => [...q, m]);
  }, []);

  const publishBurst = useCallback(() => {
    setQueue((q) => [...q, ...Array.from({ length: 4 }, () => ({ id: nextId.current++, retries: 0 }))]);
  }, []);

  const processNext = useCallback(async () => {
    if (busy) return;
    let msg: Msg | undefined;
    setQueue((q) => {
      if (q.length === 0) return q;
      msg = q[0];
      return q.slice(1);
    });
    await sleep(0);
    if (!msg) {
      setPhase("Queue empty — nothing to consume");
      return;
    }
    setBusy(true);
    const m = msg;
    setInFlight(m);
    setPhase(`Consumer pulled msg#${m.id} (delivery ${m.retries + 1}) — processing…`);
    await sleep(800);

    // flaky consumer fails the first delivery of even-id messages
    const fails = flaky && m.id % 2 === 0 && m.retries < 1;
    if (fails) {
      const retried = { ...m, retries: m.retries + 1 };
      if (retried.retries >= MAX_RETRIES) {
        setPhase(`msg#${m.id} failed ${MAX_RETRIES}× → moved to Dead-Letter Queue`);
        setDlq((d) => [...d, retried]);
      } else {
        setPhase(`✗ msg#${m.id} processing failed — NOT acked → redelivered (at-least-once)`);
        setQueue((q) => [...q, retried]);
      }
    } else {
      setPhase(`✓ msg#${m.id} processed & ACKed — removed from queue`);
      setProcessed((p) => p + 1);
    }
    setInFlight(null);
    setBusy(false);
  }, [busy, flaky]);

  const drain = useCallback(async () => {
    setBusy(true);
    // process current queue snapshot length + a little headroom for redeliveries
    for (let i = 0; i < 12; i++) {
      let has = false;
      setQueue((q) => {
        has = q.length > 0;
        return q;
      });
      await sleep(0);
      if (!has) break;
      setBusy(false);
      await processNext();
      await sleep(150);
      setBusy(true);
    }
    setBusy(false);
  }, [processNext]);

  return (
    <Panel title="Message Queue: Delivery & Acknowledgement" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={publish} disabled={busy}>
            ＋ Publish
          </Button>
          <Button variant="secondary" size="sm" onClick={publishBurst} disabled={busy}>
            Publish ×4
          </Button>
          <Button variant="secondary" size="sm" onClick={processNext} disabled={busy}>
            ▶ Consume next
          </Button>
          <Button variant="secondary" size="sm" onClick={drain} disabled={busy}>
            Drain
          </Button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
          <label className="flex items-center gap-1.5 text-xs font-mono text-text-secondary ml-1 cursor-pointer select-none">
            <input type="checkbox" checked={flaky} onChange={(e) => setFlaky(e.target.checked)} className="accent-emerald-500" />
            flaky consumer
          </label>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-stretch gap-3">
            {/* Producer */}
            <Box label="Producer" color="#3b82f6" />
            <Pipe />
            {/* Queue */}
            <div className="flex-1">
              <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-1.5 text-center">
                Queue (FIFO) · depth {queue.length}
              </div>
              <div className="min-h-[52px] rounded-md border border-border bg-surface/40 p-2 flex flex-wrap gap-1.5 items-center justify-center">
                <AnimatePresence>
                  {queue.length === 0 ? (
                    <span className="text-[11px] font-mono text-text-secondary/40 italic">empty</span>
                  ) : (
                    queue.map((m) => (
                      <motion.span
                        key={m.id + "-" + m.retries}
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        className="text-[10px] font-mono px-1.5 py-1 rounded border"
                        style={{
                          borderColor: m.retries > 0 ? "#eab30860" : `${ACCENT}50`,
                          color: m.retries > 0 ? "#eab308" : ACCENT,
                          backgroundColor: "#1a1a1a",
                        }}
                      >
                        #{m.id}
                        {m.retries > 0 && <span className="text-[8px]"> ↻{m.retries}</span>}
                      </motion.span>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>
            <Pipe />
            {/* Consumer */}
            <Box label="Consumer" color={ACCENT} active={!!inFlight} badge={inFlight ? `#${inFlight.id}` : undefined} />
          </div>

          <div className="mt-4 h-6 text-center">
            <AnimatePresence mode="wait">
              {phase && (
                <motion.span
                  key={phase}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs font-mono"
                  style={{ color: phase.startsWith("✓") ? "#22c55e" : phase.startsWith("✗") || phase.includes("Dead-Letter") ? "#ef4444" : ACCENT }}
                >
                  {phase}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat label="Processed" value={String(processed)} color="#22c55e" />
          <Stat label="In Queue" value={String(queue.length)} color={ACCENT} />
          <Stat label="Dead-Letter" value={String(dlq.length)} color={dlq.length > 0 ? "#ef4444" : "#6b7280"} />
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          The queue decouples producer from consumer — publish faster than you consume and messages buffer instead of overwhelming the consumer. Turn on "flaky consumer": a failed message isn't ACKed, so it's redelivered (at-least-once). After {MAX_RETRIES} failures it lands in the Dead-Letter Queue instead of looping forever.
        </p>
      </div>
    </Panel>
  );
}

function Box({ label, color, active, badge }: { label: string; color: string; active?: boolean; badge?: string }) {
  return (
    <motion.div
      animate={active ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      className="rounded-lg border px-3 py-2 flex flex-col items-center justify-center text-center flex-shrink-0 w-[84px]"
      style={{ borderColor: active ? color : "#374151", backgroundColor: active ? `${color}18` : "#1a1a1a" }}
    >
      <span className="text-xs font-mono font-bold" style={{ color }}>
        {label}
      </span>
      {badge && <span className="text-[9px] font-mono text-text-secondary mt-0.5">{badge}</span>}
    </motion.div>
  );
}

function Pipe() {
  return <div className="self-center text-text-secondary/50 text-sm">—</div>;
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface/40 py-2">
      <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">{label}</div>
      <div className="text-sm font-mono font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}
