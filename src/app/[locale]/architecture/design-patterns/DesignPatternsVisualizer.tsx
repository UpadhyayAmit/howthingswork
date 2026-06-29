"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#a855f7";

type Tab = "strategy" | "factory" | "observer";

const STRATEGIES = [
  { name: "Standard", impl: "StandardShipping", cost: "$5.00 · 5 days" },
  { name: "Express", impl: "ExpressShipping", cost: "$15.00 · 1 day" },
  { name: "Drone", impl: "DroneShipping", cost: "$40.00 · 1 hour" },
];

const PRODUCTS = [
  { type: "pdf", creates: "PdfExporter", out: "→ binary PDF stream" },
  { type: "csv", creates: "CsvExporter", out: "→ comma-separated rows" },
  { type: "html", creates: "HtmlExporter", out: "→ <table> markup" },
];

const OBSERVERS = [
  { name: "📈 ChartWidget", reaction: "re-draws the price line" },
  { name: "🔔 AlertService", reaction: "checks threshold, may notify" },
  { name: "🗃 AuditLogger", reaction: "appends tick to the log" },
];

export default function DesignPatternsVisualizer() {
  const [tab, setTab] = useState<Tab>("strategy");

  // strategy
  const [strat, setStrat] = useState(0);
  // factory
  const [made, setMade] = useState<number | null>(null);
  // observer
  const [notified, setNotified] = useState(false);
  const [price, setPrice] = useState(100);

  const notify = () => {
    setPrice((p) => p + Math.round((Math.random() - 0.4) * 10));
    setNotified(true);
    setTimeout(() => setNotified(false), 1400);
  };

  return (
    <Panel title="Gang of Four: Strategy · Factory · Observer" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex gap-2">
          {(["strategy", "factory", "observer"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all capitalize"
              style={{
                borderColor: tab === t ? ACCENT : "#374151",
                backgroundColor: tab === t ? `${ACCENT}20` : "transparent",
                color: tab === t ? ACCENT : "#9ca3af",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="rounded-lg border border-border bg-black/30 p-4 min-h-[180px]"
          >
            {tab === "strategy" && (
              <div>
                <p className="text-xs text-text-secondary mb-3">
                  <span style={{ color: ACCENT }}>Strategy</span> — swap an algorithm at runtime behind one interface. The context calls
                  <span className="font-mono"> strategy.calculate()</span> without knowing which one it is.
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {STRATEGIES.map((s, i) => (
                    <button
                      key={s.name}
                      onClick={() => setStrat(i)}
                      className="px-3 py-1.5 rounded-md text-xs font-mono border transition-all"
                      style={{
                        borderColor: strat === i ? ACCENT : "#374151",
                        backgroundColor: strat === i ? `${ACCENT}18` : "transparent",
                        color: strat === i ? ACCENT : "#9ca3af",
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
                <div className="rounded-md border border-border bg-surface/40 p-3 font-mono text-xs">
                  <span className="text-text-secondary">checkout.setStrategy(new </span>
                  <span style={{ color: ACCENT }}>{STRATEGIES[strat].impl}</span>
                  <span className="text-text-secondary">())</span>
                  <div className="mt-1 text-green-400">→ cost() = {STRATEGIES[strat].cost}</div>
                </div>
              </div>
            )}

            {tab === "factory" && (
              <div>
                <p className="text-xs text-text-secondary mb-3">
                  <span style={{ color: ACCENT }}>Factory</span> — centralize object creation. Ask for a type; the factory decides which concrete
                  class to instantiate, so callers never use <span className="font-mono">new</span> directly.
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PRODUCTS.map((p, i) => (
                    <button
                      key={p.type}
                      onClick={() => setMade(i)}
                      className="px-3 py-1.5 rounded-md text-xs font-mono border transition-all uppercase"
                      style={{
                        borderColor: made === i ? ACCENT : "#374151",
                        backgroundColor: made === i ? `${ACCENT}18` : "transparent",
                        color: made === i ? ACCENT : "#9ca3af",
                      }}
                    >
                      {p.type}
                    </button>
                  ))}
                </div>
                <div className="rounded-md border border-border bg-surface/40 p-3 font-mono text-xs min-h-[58px]">
                  {made === null ? (
                    <span className="text-text-secondary/50 italic">pick a format…</span>
                  ) : (
                    <>
                      <span className="text-text-secondary">ExporterFactory.create(&quot;{PRODUCTS[made].type}&quot;)</span>
                      <div className="mt-1">
                        <span className="text-text-secondary">→ returns </span>
                        <span style={{ color: ACCENT }}>new {PRODUCTS[made].creates}()</span>
                      </div>
                      <div className="text-green-400">{PRODUCTS[made].out}</div>
                    </>
                  )}
                </div>
              </div>
            )}

            {tab === "observer" && (
              <div>
                <p className="text-xs text-text-secondary mb-3">
                  <span style={{ color: ACCENT }}>Observer</span> — one subject, many subscribers. When the subject changes it notifies all observers;
                  they react independently and can subscribe/unsubscribe freely.
                </p>
                <div className="flex items-center gap-3 mb-3">
                  <Button variant="primary" size="sm" onClick={notify}>
                    ▶ price.set({price})
                  </Button>
                  <span className="text-xs font-mono text-text-secondary">Subject: StockPrice</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {OBSERVERS.map((o) => (
                    <motion.div
                      key={o.name}
                      animate={notified ? { borderColor: [ACCENT, "#374151"], scale: [1, 1.04, 1] } : {}}
                      transition={{ duration: 0.6 }}
                      className="rounded-md border border-border bg-surface/40 p-2.5"
                    >
                      <div className="text-xs font-mono text-text-primary">{o.name}</div>
                      <div className="text-[10px] font-mono mt-1" style={{ color: notified ? ACCENT : "#6b7280" }}>
                        {notified ? `notified → ${o.reaction}` : "waiting…"}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Strategy swaps behavior, Factory swaps creation, Observer broadcasts change. All three share one idea: program to an interface so concrete types can vary without touching the code that uses them — the practical face of Open/Closed and polymorphism.
        </p>
      </div>
    </Panel>
  );
}
