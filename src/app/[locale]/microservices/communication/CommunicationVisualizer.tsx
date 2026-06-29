"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

type Style = "rest" | "grpc" | "messaging";

const STYLES: Record<Style, { label: string; sync: string; format: string; coupling: string; best: string }> = {
  rest: { label: "REST / HTTP", sync: "Synchronous (request→response)", format: "JSON over HTTP/1.1 (text, verbose)", coupling: "Temporal: both must be up", best: "Public APIs, broad compatibility, simplicity" },
  grpc: { label: "gRPC", sync: "Synchronous (+ streaming)", format: "Protobuf over HTTP/2 (binary, compact)", coupling: "Contract-first (.proto), both up", best: "Low-latency internal service-to-service calls" },
  messaging: { label: "Async Messaging", sync: "Asynchronous (fire-and-forget)", format: "Events/commands via a broker", coupling: "Decoupled: receiver can be offline", best: "Resilience, fan-out, load leveling, events" },
};

export default function CommunicationVisualizer() {
  const [style, setStyle] = useState<Style>("rest");
  const [phase, setPhase] = useState(0); // 0 idle, 1 out, 2 at-target/broker, 3 back/consumed
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string>("");

  const send = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setPhase(1);
    if (style === "messaging") {
      setLog("A publishes a message to the broker and returns immediately…");
      await sleep(700);
      setPhase(2);
      setLog("Message sits in the broker — A is already done, not waiting.");
      await sleep(900);
      setPhase(3);
      setLog("B consumes the message later, at its own pace. No response to A.");
      await sleep(900);
    } else {
      setLog(style === "grpc" ? "A opens an HTTP/2 stream, sends a binary protobuf request…" : "A sends an HTTP/JSON request and BLOCKS, waiting…");
      await sleep(800);
      setPhase(2);
      setLog("B processes the request while A is blocked.");
      await sleep(700);
      setPhase(3);
      setLog("B responds; A unblocks with the result. Both had to be online.");
      await sleep(800);
    }
    setPhase(0);
    setBusy(false);
  }, [style, busy]);

  const s = STYLES[style];

  return (
    <Panel title="Inter-Service Communication" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {(Object.keys(STYLES) as Style[]).map((k) => (
            <button
              key={k}
              onClick={() => {
                setStyle(k);
                setLog("");
              }}
              disabled={busy}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: style === k ? ACCENT : "#374151",
                backgroundColor: style === k ? `${ACCENT}20` : "transparent",
                color: style === k ? ACCENT : "#9ca3af",
              }}
            >
              {STYLES[k].label}
            </button>
          ))}
          <Button variant="primary" size="sm" onClick={send} disabled={busy}>
            ▶ Send
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-5">
          <div className="flex items-center justify-between relative">
            <Box label="Service A" color="#3b82f6" active={phase === 1 || (phase === 3 && style !== "messaging")} />

            {style === "messaging" ? (
              <Box label="🔌 Broker" color={ACCENT} active={phase === 2} small />
            ) : (
              <div className="flex-1 mx-2 relative h-8">
                <AnimatePresence>
                  {phase === 1 && (
                    <motion.div
                      initial={{ left: "0%", opacity: 0 }}
                      animate={{ left: "85%", opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.7 }}
                      className="absolute top-1.5 text-xs"
                    >
                      📦→
                    </motion.div>
                  )}
                  {phase === 3 && (
                    <motion.div
                      initial={{ right: "0%", opacity: 0 }}
                      animate={{ right: "85%", opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.7 }}
                      className="absolute top-1.5 text-xs"
                    >
                      ←✓
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {style === "messaging" && (
              <div className="flex-1 mx-2 relative h-8">
                <AnimatePresence>
                  {phase === 1 && (
                    <motion.div initial={{ left: "0%" }} animate={{ left: "40%" }} className="absolute top-1.5 text-xs">📨→</motion.div>
                  )}
                  {phase === 3 && (
                    <motion.div initial={{ left: "50%" }} animate={{ left: "90%" }} className="absolute top-1.5 text-xs">→📨</motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <Box label="Service B" color="#10b981" active={phase === 2 || (phase === 3 && style === "messaging")} />
          </div>

          <div className="mt-4 h-5 text-center">
            <AnimatePresence mode="wait">
              {log && (
                <motion.span key={log} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs font-mono" style={{ color: ACCENT }}>
                  {log}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <Trait label="Style" value={s.sync} />
          <Trait label="Format" value={s.format} />
          <Trait label="Coupling" value={s.coupling} />
          <Trait label="Best for" value={s.best} highlight />
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Synchronous calls (REST, gRPC) are simple and immediate but couple services in time — the caller blocks and both must be up, so failures cascade. Asynchronous messaging decouples them: the sender fires and forgets, the receiver works later, and either can be down without breaking the other — at the cost of eventual consistency. Use sync for queries that need an answer now; async for events and workflows.
        </p>
      </div>
    </Panel>
  );
}

function Box({ label, color, active, small }: { label: string; color: string; active: boolean; small?: boolean }) {
  return (
    <motion.div
      animate={active ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      className={`rounded-lg border ${small ? "px-2 py-1.5" : "px-3 py-2"} text-center flex-shrink-0`}
      style={{ borderColor: active ? color : "#374151", backgroundColor: active ? `${color}18` : "#1a1a1a" }}
    >
      <span className="text-xs font-mono font-bold" style={{ color }}>
        {label}
      </span>
    </motion.div>
  );
}

function Trait({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-surface/40 px-3 py-2">
      <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">{label}</div>
      <div className="text-[11px] font-mono mt-0.5" style={{ color: highlight ? ACCENT : "#d1d5db" }}>
        {value}
      </div>
    </div>
  );
}
