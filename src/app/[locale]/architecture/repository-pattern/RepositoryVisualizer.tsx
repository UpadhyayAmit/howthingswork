"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#a855f7";

interface Op {
  id: number;
  text: string;
}

export default function RepositoryVisualizer() {
  const [committed, setCommitted] = useState<string[]>(["Order #1001", "Customer: Ada"]);
  const [pending, setPending] = useState<Op[]>([]);
  const [flash, setFlash] = useState<{ text: string; ok: boolean } | null>(null);
  const [opId, setOpId] = useState(1);

  const note = (text: string, ok: boolean) => {
    setFlash({ text, ok });
    setTimeout(() => setFlash(null), 2400);
  };

  const stage = (text: string) => {
    setPending((p) => [...p, { id: opId, text }]);
    setOpId((n) => n + 1);
  };

  const commit = () => {
    if (pending.length === 0) return note("Nothing staged — Unit of Work is empty", false);
    // atomic: all pending become committed together
    setCommitted((c) => [...c, ...pending.map((p) => p.text.replace(/^INSERT |^UPDATE /, ""))]);
    note(`✓ COMMIT — ${pending.length} change(s) saved in ONE transaction`, true);
    setPending([]);
  };

  const rollback = () => {
    if (pending.length === 0) return note("Nothing to roll back", false);
    note(`↩ ROLLBACK — ${pending.length} staged change(s) discarded, DB untouched`, false);
    setPending([]);
  };

  const reset = () => {
    setCommitted(["Order #1001", "Customer: Ada"]);
    setPending([]);
    setFlash(null);
    setOpId(1);
  };

  return (
    <Panel title="Repository + Unit of Work" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => stage(`INSERT Order #${1002 + opId}`)}>
            ＋ orders.add()
          </Button>
          <Button variant="secondary" size="sm" onClick={() => stage("UPDATE Customer: Ada (tier→Gold)")}>
            ✎ customers.update()
          </Button>
          <Button variant="primary" size="sm" onClick={commit}>
            ✓ uow.commit()
          </Button>
          <Button variant="ghost" size="sm" onClick={rollback}>
            ↩ rollback()
          </Button>
          <Button variant="ghost" size="sm" onClick={reset}>
            Reset
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Unit of Work (pending) */}
          <div className="rounded-lg border bg-black/30 p-3" style={{ borderColor: `${ACCENT}40` }}>
            <div className="text-[10px] font-mono uppercase tracking-widest mb-2" style={{ color: ACCENT }}>
              Unit of Work · {pending.length} pending change(s)
            </div>
            <div className="space-y-1.5 min-h-[110px]">
              <AnimatePresence>
                {pending.length === 0 ? (
                  <span className="text-[11px] font-mono text-text-secondary/40 italic">no staged changes — they live in memory until commit</span>
                ) : (
                  pending.map((op) => (
                    <motion.div
                      key={op.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      className="text-[11px] font-mono px-2 py-1.5 rounded border"
                      style={{ borderColor: `${ACCENT}40`, color: ACCENT, backgroundColor: `${ACCENT}10` }}
                    >
                      {op.text}
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Database (committed) */}
          <div className="rounded-lg border border-border bg-black/30 p-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-green-400 mb-2">
              🗄 Database · {committed.length} committed row(s)
            </div>
            <div className="space-y-1.5 min-h-[110px]">
              <AnimatePresence>
                {committed.map((row, i) => (
                  <motion.div
                    key={row + i}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-[11px] font-mono px-2 py-1.5 rounded border border-green-500/30 bg-green-500/5 text-green-300"
                  >
                    {row}
                  </motion.div>
                ))}
              </AnimatePresence>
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
                style={{ color: flash.ok ? "#22c55e" : flash.text.startsWith("↩") ? "#eab308" : "#ef4444" }}
              >
                {flash.text}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Repositories give a collection-like API over storage (orders.add, customers.update) and hide the SQL. The Unit of Work tracks all changes in memory and commits them as ONE atomic transaction — stage several edits, then commit (all persist) or roll back (none do). The business code never sees a connection or a transaction.
        </p>
      </div>
    </Panel>
  );
}
