"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#10b981";

interface Span {
  service: string;
  start: number;
  dur: number;
  depth: number;
  slow?: boolean;
}

const NORMAL: Span[] = [
  { service: "api-gateway", start: 0, dur: 260, depth: 0 },
  { service: "orders-service", start: 20, dur: 220, depth: 1 },
  { service: "inventory-service", start: 40, dur: 50, depth: 2 },
  { service: "payments-service", start: 100, dur: 120, depth: 2 },
  { service: "  └ postgres", start: 120, dur: 70, depth: 3 },
];

const SLOW: Span[] = [
  { service: "api-gateway", start: 0, dur: 520, depth: 0 },
  { service: "orders-service", start: 20, dur: 480, depth: 1 },
  { service: "inventory-service", start: 40, dur: 330, depth: 2, slow: true },
  { service: "payments-service", start: 380, dur: 120, depth: 2 },
  { service: "  └ postgres", start: 400, dur: 70, depth: 3 },
];

function traceId() {
  return Array.from({ length: 16 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
}

export default function ObservabilityVisualizer() {
  const [slow, setSlow] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [tid, setTid] = useState("—");
  const [busy, setBusy] = useState(false);

  const spans = slow ? SLOW : NORMAL;
  const total = useMemo(() => Math.max(...spans.map((s) => s.start + s.dur)), [spans]);

  const trace = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setRevealed(0);
    setTid(traceId());
    for (let i = 1; i <= spans.length; i++) {
      setRevealed(i);
      await sleep(400);
    }
    setBusy(false);
  }, [spans, busy]);

  return (
    <Panel title="Distributed Trace — One Request Across Services" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={trace} disabled={busy}>
            ▶ Trace a request
          </Button>
          <button
            onClick={() => setSlow((v) => !v)}
            disabled={busy}
            className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
            style={{
              borderColor: slow ? "#ef4444" : "#374151",
              backgroundColor: slow ? "#ef444412" : "transparent",
              color: slow ? "#ef4444" : "#6b7280",
            }}
          >
            {slow ? "☑" : "☐"} inject latency in inventory
          </button>
          <span className="text-[11px] font-mono text-text-secondary">
            trace_id: <span style={{ color: ACCENT }}>{tid}</span>
          </span>
        </div>

        {/* waterfall */}
        <div className="rounded-lg border border-border bg-black/30 p-4 space-y-2">
          <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
            <span>span waterfall</span>
            <span>total {total}ms</span>
          </div>
          {spans.map((s, i) => {
            const show = i < revealed;
            const leftPct = (s.start / total) * 100;
            const widthPct = (s.dur / total) * 100;
            const color = s.slow ? "#ef4444" : ACCENT;
            return (
              <div key={s.service} className="flex items-center gap-2">
                <div className="w-32 text-[10px] font-mono text-text-secondary truncate" style={{ paddingLeft: s.depth * 6 }}>
                  {s.service}
                </div>
                <div className="flex-1 h-5 relative rounded bg-surface/40">
                  {show && (
                    <motion.div
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: `${widthPct}%`, opacity: 1 }}
                      transition={{ duration: 0.35 }}
                      className="absolute top-0 h-5 rounded flex items-center px-1.5"
                      style={{ left: `${leftPct}%`, backgroundColor: `${color}30`, border: `1px solid ${color}` }}
                    >
                      <span className="text-[9px] font-mono whitespace-nowrap" style={{ color }}>
                        {s.dur}ms{s.slow ? " ⚠ bottleneck" : ""}
                      </span>
                    </motion.div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* correlated logs */}
        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-[11px] min-h-[90px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Correlated Logs (same trace_id)</div>
          {revealed === 0 ? (
            <span className="text-text-secondary/50 italic">Trace a request — every service logs with the SAME trace_id, so you can follow one request across all of them…</span>
          ) : (
            spans.slice(0, revealed).map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-text-secondary">
                <span style={{ color: ACCENT }}>{tid.slice(0, 8)}</span>{" "}
                <span className="text-text-primary">[{s.service.trim()}]</span>{" "}
                <span className={s.slow ? "text-red-400" : ""}>handled in {s.dur}ms{s.slow ? " ← slow!" : ""}</span>
              </motion.div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          When one request crosses many services, a single log file can't tell you what happened. Distributed tracing propagates a trace_id through every hop, recording a span (start + duration) per service. The waterfall reveals exactly where time went — turn on "inject latency" and the slow inventory span is obvious instantly. Metrics tell you something's wrong; traces and correlated logs tell you where.
        </p>
      </div>
    </Panel>
  );
}
