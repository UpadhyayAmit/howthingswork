"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

const SUBS = ["📧 Email", "📊 Analytics", "📦 Shipping"];

export default function EventDrivenVisualizer() {
  const [useOutbox, setUseOutbox] = useState(true);
  const [crash, setCrash] = useState(false);
  const [active, setActive] = useState<string[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [pendingOutbox, setPendingOutbox] = useState(false);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setActive([]);
    setLog([]);
    setPendingOutbox(false);
  };

  const place = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setActive([]);
    const out: string[] = [];

    if (useOutbox) {
      out.push("① BEGIN TX: INSERT order + INSERT outbox(event) — atomic, same DB");
      setLog([...out]);
      await sleep(700);
      out.push("② COMMIT ✓ — order and event persisted together");
      setPendingOutbox(true);
      setLog([...out]);
      await sleep(600);
      if (crash) {
        out.push("💥 CRASH before relay published the event…");
        setLog([...out]);
        await sleep(700);
        out.push("↻ on restart: relay scans outbox, finds the UNSENT event");
        setLog([...out]);
        await sleep(700);
      }
      out.push("③ Relay reads outbox → publishes OrderPlaced to the bus");
      setLog([...out]);
      await sleep(600);
      setPendingOutbox(false);
      out.push("④ outbox row marked sent — guaranteed at-least-once, no loss");
    } else {
      out.push("① COMMIT order to DB ✓");
      setLog([...out]);
      await sleep(700);
      if (crash) {
        out.push("💥 CRASH after DB commit, before publish…");
        setLog([...out]);
        await sleep(700);
        out.push("✗ event NEVER published — order exists but downstream never notified!");
        out.push("✗ inconsistent state: the dual-write problem");
        setLog([...out]);
        setActive([]);
        setBusy(false);
        return;
      }
      out.push("② publish OrderPlaced to the bus (separate, non-atomic step)");
    }

    setLog([...out]);
    await sleep(500);
    // fan-out
    setActive(SUBS);
    out.push(`⇉ ${SUBS.length} subscribers receive OrderPlaced and react independently`);
    setLog([...out]);
    await sleep(800);
    out.push("✓ all reactions complete (eventually consistent)");
    setLog([...out]);
    setBusy(false);
  }, [useOutbox, crash, busy]);

  return (
    <Panel title="Event-Driven Architecture — Outbox & Fan-out" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <Button variant="primary" size="sm" onClick={place} disabled={busy}>
            ▶ Place order
          </Button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
          <Toggle label="Outbox pattern" on={useOutbox} set={setUseOutbox} disabled={busy} />
          <Toggle label="Simulate crash" on={crash} set={setCrash} disabled={busy} danger />
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-center gap-2 mb-4 text-xs font-mono flex-wrap">
            <Box label="Order Svc" color="#3b82f6" />
            {useOutbox && (
              <>
                <span className="text-text-secondary">→</span>
                <Box label={`📤 Outbox${pendingOutbox ? " (1)" : ""}`} color={pendingOutbox ? "#eab308" : ACCENT} active={pendingOutbox} />
              </>
            )}
            <span className="text-text-secondary">→</span>
            <Box label="🔌 Event Bus" color={ACCENT} active={active.length > 0} />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {SUBS.map((s) => {
              const on = active.includes(s);
              return (
                <motion.div
                  key={s}
                  animate={on ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                  className="rounded-lg border p-2 text-center"
                  style={{ borderColor: on ? ACCENT : "#374151", backgroundColor: on ? `${ACCENT}18` : "#1a1a1a" }}
                >
                  <div className="text-[11px] font-mono" style={{ color: on ? ACCENT : "#9ca3af" }}>
                    {s}
                  </div>
                  <div className="text-[8px] font-mono text-text-secondary">subscriber</div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[150px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Event Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">
              Turn ON "Simulate crash" and compare: without the outbox the event is lost; with it, the relay still delivers after restart.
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
                    : line.startsWith("✗") || line.startsWith("💥")
                    ? "text-red-400"
                    : line.startsWith("↻")
                    ? "text-amber-400"
                    : line.includes("⇉")
                    ? "text-cyan-300"
                    : "text-text-secondary"
                }
              >
                {line}
              </motion.div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          In event-driven systems a service emits events and others react independently — great for decoupling and fan-out. But saving to the DB and publishing an event are two operations: a crash between them loses the event (the dual-write problem). The Outbox pattern writes the event into the same DB transaction as the data, then a relay reliably publishes it — so the event is never lost.
        </p>
      </div>
    </Panel>
  );
}

function Box({ label, color, active }: { label: string; color: string; active?: boolean }) {
  return (
    <motion.div
      animate={active ? { scale: [1, 1.05, 1] } : { scale: 1 }}
      className="rounded-lg border px-3 py-2 text-center"
      style={{ borderColor: active ? color : "#374151", backgroundColor: active ? `${color}18` : "#1a1a1a" }}
    >
      <span className="font-bold" style={{ color }}>
        {label}
      </span>
    </motion.div>
  );
}

function Toggle({ label, on, set, disabled, danger }: { label: string; on: boolean; set: (v: boolean) => void; disabled: boolean; danger?: boolean }) {
  const c = danger ? "#ef4444" : ACCENT;
  return (
    <button
      onClick={() => set(!on)}
      disabled={disabled}
      className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
      style={{ borderColor: on ? c : "#374151", backgroundColor: on ? `${c}15` : "transparent", color: on ? c : "#6b7280" }}
    >
      {on ? "☑" : "☐"} {label}
    </button>
  );
}
