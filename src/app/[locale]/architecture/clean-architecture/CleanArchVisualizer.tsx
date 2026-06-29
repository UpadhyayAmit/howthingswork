"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#06b6d4";

// outer (index 0) → inner (index 3)
const LAYERS = [
  {
    key: "frameworks",
    name: "Frameworks & Drivers",
    color: "#64748b",
    role: "Web framework, database, UI, external APIs. The volatile outer shell — details that change often.",
    depends: "May depend on everything inward. Nothing depends on it.",
  },
  {
    key: "adapters",
    name: "Interface Adapters",
    color: "#a855f7",
    role: "Controllers, presenters, gateways, repository implementations. Translate between the outside world and use cases.",
    depends: "Depends on Use Cases & Entities. Converts data across the boundary.",
  },
  {
    key: "usecases",
    name: "Use Cases",
    color: "#06b6d4",
    role: "Application-specific business rules — orchestrates entities to fulfill one user action (e.g. PlaceOrder).",
    depends: "Depends only on Entities. Defines interfaces (ports) the outer layers implement.",
  },
  {
    key: "entities",
    name: "Entities",
    color: "#10b981",
    role: "Enterprise-wide business rules and core domain objects. The most stable, most reusable code.",
    depends: "Depends on NOTHING. Pure domain — no framework, no database.",
  },
];

export default function CleanArchVisualizer() {
  const [selected, setSelected] = useState(2);
  const [flowStep, setFlowStep] = useState<number | null>(null);
  const [running, setRunning] = useState(false);

  const trace = useCallback(async () => {
    if (running) return;
    setRunning(true);
    // inward: 0→1→2→3, then back out 2→1→0
    for (const s of [0, 1, 2, 3, 2, 1, 0]) {
      setFlowStep(s);
      await sleep(450);
    }
    setFlowStep(null);
    setRunning(false);
  }, [running]);

  const sel = LAYERS[selected];

  return (
    <Panel title="Clean Architecture — The Dependency Rule" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={trace} disabled={running}>
            ▶ Trace a request
          </Button>
          <span className="text-[11px] font-mono text-text-secondary">
            click a ring to inspect it · dependencies only ever point inward →
          </span>
        </div>

        {/* Concentric layers */}
        <div className="rounded-lg border border-border bg-black/30 p-5 flex justify-center">
          <div className="w-full max-w-md">
            {LAYERS.map((layer, i) => {
              const isSel = selected === i;
              const isFlow = flowStep === i;
              const pad = "p-4";
              return (
                <motion.button
                  key={layer.key}
                  onClick={() => setSelected(i)}
                  animate={isFlow ? { scale: [1, 1.03, 1] } : { scale: 1 }}
                  className={`w-full rounded-xl border ${pad} text-center transition-colors`}
                  style={{
                    borderColor: isFlow ? layer.color : isSel ? layer.color : "#374151",
                    backgroundColor: isFlow ? `${layer.color}25` : isSel ? `${layer.color}12` : "#14141f",
                    boxShadow: isFlow ? `0 0 16px ${layer.color}50` : "none",
                    marginBottom: i < LAYERS.length - 1 ? 0 : 0,
                  }}
                >
                  <span className="text-xs font-mono font-semibold" style={{ color: layer.color }}>
                    {layer.name}
                  </span>
                  {i < LAYERS.length - 1 && (
                    <div className="mt-3 mb-1 flex items-center justify-center">
                      <span className="text-[10px] font-mono text-text-secondary">↓ depends on ↓</span>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Selected layer detail */}
        <motion.div
          key={sel.key}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-border bg-elevated p-4"
        >
          <h3 className="text-sm font-bold mb-1" style={{ color: sel.color, fontFamily: "var(--font-heading)" }}>
            {sel.name}
          </h3>
          <p className="text-xs text-text-secondary leading-relaxed mb-2">{sel.role}</p>
          <p className="text-[11px] font-mono" style={{ color: sel.color }}>
            ⮕ {sel.depends}
          </p>
        </motion.div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          The one rule: source-code dependencies point only inward. Inner layers (Entities, Use Cases) know nothing about outer ones (frameworks, DB, UI) — those are plugged in behind interfaces. "Trace a request" shows control flowing in to the use case and back out, while dependencies stay pointed at the stable core. Swap Postgres for Mongo, or REST for gRPC, and the business rules never change.
        </p>
      </div>
    </Panel>
  );
}
