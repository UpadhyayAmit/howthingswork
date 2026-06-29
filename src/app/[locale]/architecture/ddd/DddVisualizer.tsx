"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#06b6d4";

interface Item {
  id: number;
  name: string;
  qty: number;
}

export default function DddVisualizer() {
  const [items, setItems] = useState<Item[]>([{ id: 1, name: "Keyboard", qty: 1 }]);
  const [confirmed, setConfirmed] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const nextId = useState(() => ({ v: 2 }))[0];

  const flash = (text: string, ok: boolean) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 2600);
  };

  // All mutations go THROUGH the aggregate root — it guards invariants.
  const addItem = () => {
    if (confirmed) return flash("✗ Invariant: can't modify a confirmed order", false);
    if (items.length >= 5) return flash("✗ Invariant: max 5 line items per order", false);
    setItems((prev) => [...prev, { id: nextId.v++, name: "New Item", qty: 1 }]);
    flash("✓ Order.addItem() — root validated & applied", true);
  };

  const changeQty = (id: number, delta: number) => {
    if (confirmed) return flash("✗ Invariant: can't modify a confirmed order", false);
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const q = it.qty + delta;
        if (q < 1) {
          flash("✗ Invariant: quantity must be ≥ 1", false);
          return it;
        }
        flash("✓ quantity changed through the root", true);
        return { ...it, qty: q };
      })
    );
  };

  const confirm = () => {
    if (items.length === 0) return flash("✗ Invariant: can't confirm an empty order", false);
    setConfirmed(true);
    flash("✓ OrderConfirmed event raised — aggregate now immutable", true);
  };

  const reset = () => {
    setItems([{ id: 1, name: "Keyboard", qty: 1 }]);
    setConfirmed(false);
    setMsg(null);
    nextId.v = 2;
  };

  const total = items.reduce((s, i) => s + i.qty, 0);

  return (
    <Panel title="Order Aggregate — Invariants via the Root" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="secondary" size="sm" onClick={addItem} disabled={confirmed}>
            ＋ addItem()
          </Button>
          <Button variant="primary" size="sm" onClick={confirm} disabled={confirmed}>
            ✓ confirm()
          </Button>
          <Button variant="ghost" size="sm" onClick={reset}>
            Reset
          </Button>
          <span
            className="text-[11px] font-mono px-2 py-1 rounded border"
            style={{
              borderColor: confirmed ? "#22c55e60" : `${ACCENT}50`,
              color: confirmed ? "#22c55e" : ACCENT,
            }}
          >
            {confirmed ? "state: Confirmed (immutable)" : "state: Draft"}
          </span>
        </div>

        {/* Aggregate boundary */}
        <div className="rounded-xl border-2 border-dashed p-4" style={{ borderColor: `${ACCENT}50` }}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono font-bold" style={{ color: ACCENT }}>
              ◆ Order &lt;&lt;Aggregate Root&gt;&gt;
            </span>
            <span className="text-[10px] font-mono text-text-secondary">consistency boundary</span>
          </div>

          <div className="space-y-2">
            <AnimatePresence>
              {items.map((it) => (
                <motion.div
                  key={it.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className="flex items-center justify-between rounded-lg border border-border bg-surface/40 px-3 py-2"
                >
                  <div className="text-xs font-mono">
                    <span className="text-text-secondary">OrderLine</span>{" "}
                    <span className="text-text-primary">{it.name}</span>{" "}
                    <span className="text-[10px] text-text-secondary">«entity»</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => changeQty(it.id, -1)} disabled={confirmed} className="text-xs px-1.5 rounded border border-border disabled:opacity-40">−</button>
                    <span className="text-xs font-mono w-5 text-center" style={{ color: ACCENT }}>{it.qty}</span>
                    <button onClick={() => changeQty(it.id, 1)} disabled={confirmed} className="text-xs px-1.5 rounded border border-border disabled:opacity-40">＋</button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-text-secondary border-t border-border pt-2">
            <span>Money total «value object»</span>
            <span style={{ color: ACCENT }}>{total} units</span>
          </div>
        </div>

        <div className="h-5">
          <AnimatePresence mode="wait">
            {msg && (
              <motion.span
                key={msg.text}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs font-mono"
                style={{ color: msg.ok ? "#22c55e" : "#ef4444" }}
              >
                {msg.text}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Every change must go through the aggregate root (Order), which enforces the invariants — quantity ≥ 1, max 5 lines, no edits after confirmation. Outside code can never reach an OrderLine directly and corrupt the order. Confirming raises a domain event and freezes the aggregate.
        </p>
      </div>
    </Panel>
  );
}
