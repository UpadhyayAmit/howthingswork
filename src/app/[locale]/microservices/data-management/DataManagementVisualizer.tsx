"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#ec4899";

type Mode = "composition" | "cqrs";

const SERVICES = [
  { id: "orders", label: "Orders", db: "orders-db" },
  { id: "customers", label: "Customers", db: "customers-db" },
  { id: "products", label: "Products", db: "products-db" },
];

export default function DataManagementVisualizer() {
  const [mode, setMode] = useState<Mode>("composition");
  const [active, setActive] = useState<string[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [calls, setCalls] = useState(0);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setActive([]);
    setLog([]);
    setCalls(0);
  };

  const run = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    reset();
    const out: string[] = ['Query: "order #42 + customer name + product titles"'];
    setLog([...out]);
    await sleep(400);

    if (mode === "composition") {
      out.push("✗ can't JOIN — each service owns a SEPARATE database");
      setLog([...out]);
      await sleep(500);
      // call each service in turn
      let c = 0;
      for (const s of SERVICES) {
        setActive([s.id]);
        c++;
        setCalls(c);
        out.push(`  → call ${s.label}-service API (network hop ${c})`);
        setLog([...out]);
        await sleep(550);
      }
      setActive(SERVICES.map((s) => s.id));
      out.push("  ⚙ application joins the 3 responses in memory");
      setLog([...out]);
      await sleep(600);
      out.push("✓ result assembled — but 3 round trips, and a partial failure breaks it");
    } else {
      out.push("→ single read from the denormalized OrderView read model");
      setActive(["orders"]);
      setCalls(1);
      setLog([...out]);
      await sleep(700);
      out.push("✓ one fast query — view was pre-joined by events (eventually consistent)");
    }
    setLog([...out]);
    setBusy(false);
  }, [mode, busy]);

  return (
    <Panel title="Database-per-Service & Cross-Service Queries" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {(["composition", "cqrs"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                reset();
              }}
              disabled={busy}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: mode === m ? ACCENT : "#374151",
                backgroundColor: mode === m ? `${ACCENT}20` : "transparent",
                color: mode === m ? ACCENT : "#9ca3af",
              }}
            >
              {m === "composition" ? "API Composition" : "CQRS Read Model"}
            </button>
          ))}
          <Button variant="primary" size="sm" onClick={run} disabled={busy}>
            ▶ Run query
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          {mode === "cqrs" && (
            <div className="mb-3 rounded-lg border p-2 text-center" style={{ borderColor: ACCENT, backgroundColor: `${ACCENT}10` }}>
              <span className="text-[11px] font-mono" style={{ color: ACCENT }}>
                📖 OrderView (read model) — pre-joined, updated by events
              </span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            {SERVICES.map((s) => {
              const on = active.includes(s.id);
              const dim = mode === "cqrs" && s.id !== "orders";
              return (
                <motion.div
                  key={s.id}
                  animate={on ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                  className="rounded-lg border p-2.5 text-center"
                  style={{
                    borderColor: on ? ACCENT : "#374151",
                    backgroundColor: on ? `${ACCENT}18` : "#1a1a1a",
                    opacity: dim ? 0.4 : 1,
                  }}
                >
                  <div className="text-[11px] font-mono font-semibold text-text-primary">{s.label}</div>
                  <div className="text-[9px] font-mono text-text-secondary mt-0.5">🗄 {s.db}</div>
                </motion.div>
              );
            })}
          </div>
          {mode === "cqrs" && (
            <div className="mt-2 text-[9px] font-mono text-text-secondary text-center">
              services still own their DBs; the read model subscribes to their events to stay current
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-center">
          <Stat label="Network calls" value={String(calls)} color={calls > 1 ? "#eab308" : "#22c55e"} />
          <Stat label="Approach" value={mode === "composition" ? "join in app" : "pre-joined view"} color={ACCENT} />
        </div>

        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[130px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Query Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">Run the query in both modes — composition makes 3 calls and joins in code; CQRS reads one pre-joined view…</span>
          ) : (
            log.map((line, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className={
                  line.startsWith("✓")
                    ? "text-green-400"
                    : line.startsWith("✗")
                    ? "text-red-400"
                    : line.includes("⚙")
                    ? "text-pink-300"
                    : line.startsWith("→") || line.includes("→")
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
          Each microservice owns its own database — no other service touches it directly, which keeps services decoupled. But that means you can't write a SQL JOIN across services. You either compose data in the application (call each service and merge — more calls, partial-failure risk) or maintain a denormalized read model kept in sync by events (CQRS) for fast queries at the cost of eventual consistency.
        </p>
      </div>
    </Panel>
  );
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
