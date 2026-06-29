"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

interface Event {
  id: number;
  type: "Deposited" | "Withdrawn";
  amount: number;
}

function fold(events: Event[]) {
  return events.reduce((bal, e) => (e.type === "Deposited" ? bal + e.amount : bal - e.amount), 0);
}

export default function CqrsVisualizer() {
  const [events, setEvents] = useState<Event[]>([{ id: 1, type: "Deposited", amount: 100 }]);
  const [balance, setBalance] = useState(100);
  const [flash, setFlash] = useState<{ text: string; ok: boolean } | null>(null);
  const [replayIdx, setReplayIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [nextId, setNextId] = useState(2);

  const note = (text: string, ok: boolean) => {
    setFlash({ text, ok });
    setTimeout(() => setFlash(null), 2400);
  };

  // COMMAND side: validate against current state, then APPEND an event.
  const command = (type: Event["type"], amount: number) => {
    if (busy) return;
    if (type === "Withdrawn" && amount > balance) {
      return note(`✗ Command rejected: insufficient funds (balance ${balance})`, false);
    }
    const e: Event = { id: nextId, type, amount };
    setNextId((n) => n + 1);
    setEvents((prev) => [...prev, e]);
    setBalance((b) => (type === "Deposited" ? b + amount : b - amount));
    note(`→ ${type} $${amount} → event appended, read model updated`, true);
  };

  // Event sourcing: rebuild the read model by REPLAYING the log from zero.
  const rebuild = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setBalance(0);
    note("Rebuilding read model by replaying the event log…", true);
    let bal = 0;
    for (let i = 0; i < events.length; i++) {
      setReplayIdx(i);
      bal = events[i].type === "Deposited" ? bal + events[i].amount : bal - events[i].amount;
      setBalance(bal);
      await sleep(420);
    }
    setReplayIdx(null);
    note(`✓ Read model reconstructed from ${events.length} events = $${bal}`, true);
    setBusy(false);
  }, [busy, events]);

  const reset = () => {
    setEvents([{ id: 1, type: "Deposited", amount: 100 }]);
    setBalance(100);
    setNextId(2);
    setReplayIdx(null);
    setFlash(null);
  };

  return (
    <Panel title="CQRS + Event Sourcing — Bank Account" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => command("Deposited", 50)} disabled={busy}>
            ⬆ Deposit $50
          </Button>
          <Button variant="secondary" size="sm" onClick={() => command("Withdrawn", 30)} disabled={busy}>
            ⬇ Withdraw $30
          </Button>
          <Button variant="primary" size="sm" onClick={rebuild} disabled={busy}>
            ↻ Rebuild from events
          </Button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Write side: event store */}
          <div className="rounded-lg border bg-black/30 p-3" style={{ borderColor: `${ACCENT}40` }}>
            <div className="text-[10px] font-mono uppercase tracking-widest mb-2" style={{ color: ACCENT }}>
              ✍ Write Model · Event Store (append-only)
            </div>
            <div className="space-y-1.5 min-h-[140px] max-h-[180px] overflow-y-auto">
              <AnimatePresence>
                {events.map((e, i) => (
                  <motion.div
                    key={e.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{
                      opacity: 1,
                      x: 0,
                      borderColor: replayIdx === i ? ACCENT : `${ACCENT}30`,
                      backgroundColor: replayIdx === i ? `${ACCENT}25` : `${ACCENT}08`,
                    }}
                    className="text-[11px] font-mono px-2 py-1.5 rounded border flex justify-between"
                    style={{ color: e.type === "Deposited" ? "#34d399" : "#f87171" }}
                  >
                    <span>#{e.id} {e.type}</span>
                    <span>{e.type === "Deposited" ? "+" : "−"}${e.amount}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <div className="text-[9px] font-mono text-text-secondary mt-1.5">immutable · the source of truth</div>
          </div>

          {/* Read side: projection */}
          <div className="rounded-lg border border-border bg-black/30 p-3 flex flex-col">
            <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 mb-2">
              📖 Read Model · Projection
            </div>
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="text-[10px] font-mono text-text-secondary">current balance</div>
              <motion.div
                key={balance}
                initial={{ scale: 1.15, color: ACCENT }}
                animate={{ scale: 1, color: "#22c55e" }}
                className="text-3xl font-mono font-bold"
              >
                ${balance}
              </motion.div>
              <div className="text-[9px] font-mono text-text-secondary mt-2 text-center px-2">
                balance = fold(events) — derived, disposable, rebuildable
              </div>
            </div>
          </div>
        </div>

        <div className="h-5">
          <AnimatePresence mode="wait">
            {flash && (
              <motion.span
                key={flash.text}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs font-mono"
                style={{ color: flash.ok ? "#22c55e" : "#ef4444" }}
              >
                {flash.text}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          CQRS splits writes (Commands) from reads (Queries). Here commands don't UPDATE a balance — they append immutable events to the store. The read model (balance) is just a projection derived from those events. Hit "Rebuild" to watch the balance reconstructed by replaying the whole log — the events are the truth, the read model is disposable.
        </p>
      </div>
    </Panel>
  );
}
