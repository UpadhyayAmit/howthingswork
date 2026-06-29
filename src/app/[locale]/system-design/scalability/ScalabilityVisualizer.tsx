"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#f97316";
const PER_SERVER = 150; // RPS one commodity instance can serve

type Mode = "horizontal" | "vertical";

const TIERS = [
  { name: "Small", capacity: 150 },
  { name: "Medium", capacity: 320 },
  { name: "Large", capacity: 600 },
  { name: "X-Large", capacity: 900 }, // hard ceiling — biggest box money can buy
];

export default function ScalabilityVisualizer() {
  const [mode, setMode] = useState<Mode>("horizontal");
  const [load, setLoad] = useState(300);
  const [servers, setServers] = useState(3);
  const [tier, setTier] = useState(1);

  const capacity = mode === "horizontal" ? servers * PER_SERVER : TIERS[tier].capacity;
  const dropped = Math.max(0, load - capacity);
  const utilization = Math.min(100, Math.round((load / capacity) * 100));
  const overloaded = load > capacity;
  const atCeiling = mode === "vertical" && tier === TIERS.length - 1;

  const perServerLoad = useMemo(() => {
    if (mode !== "horizontal") return [];
    const served = Math.min(load, capacity);
    const each = served / servers;
    return Array.from({ length: servers }, () => each);
  }, [mode, load, servers, capacity]);

  return (
    <Panel title="Vertical vs Horizontal Scaling" accentColor={ACCENT}>
      <div className="space-y-5">
        {/* Mode toggle */}
        <div className="flex flex-wrap gap-2 items-center">
          {(["horizontal", "vertical"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all capitalize"
              style={{
                borderColor: mode === m ? ACCENT : "#374151",
                backgroundColor: mode === m ? `${ACCENT}20` : "transparent",
                color: mode === m ? ACCENT : "#9ca3af",
              }}
            >
              {m === "horizontal" ? "↔ Scale Out (Horizontal)" : "↕ Scale Up (Vertical)"}
            </button>
          ))}
        </div>

        {/* Load control */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-text-secondary">
            <span>Incoming traffic</span>
            <span style={{ color: overloaded ? "#ef4444" : "#22c55e" }}>{load} req/s</span>
          </div>
          <input
            type="range"
            min={50}
            max={1500}
            step={50}
            value={load}
            onChange={(e) => setLoad(Number(e.target.value))}
            className="w-full accent-orange-500"
          />
        </div>

        {/* Capacity controls */}
        {mode === "horizontal" ? (
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-text-secondary">Instances:</span>
            <Button variant="secondary" size="sm" onClick={() => setServers((s) => Math.max(1, s - 1))} disabled={servers <= 1}>
              −
            </Button>
            <span className="text-sm font-mono font-bold text-text-primary w-6 text-center">{servers}</span>
            <Button variant="secondary" size="sm" onClick={() => setServers((s) => Math.min(8, s + 1))} disabled={servers >= 8}>
              +
            </Button>
            <span className="text-[11px] font-mono text-text-secondary">× {PER_SERVER} req/s each</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-text-secondary mr-1">Instance size:</span>
            {TIERS.map((t, i) => (
              <button
                key={t.name}
                onClick={() => setTier(i)}
                className="px-2.5 py-1 rounded-md text-[11px] font-mono border transition-all"
                style={{
                  borderColor: tier === i ? ACCENT : "#374151",
                  backgroundColor: tier === i ? `${ACCENT}20` : "transparent",
                  color: tier === i ? ACCENT : "#9ca3af",
                }}
              >
                {t.name} · {t.capacity}
              </button>
            ))}
          </div>
        )}

        {/* Visualization */}
        <div className="rounded-lg border border-border bg-black/30 p-4 min-h-[180px]">
          {mode === "horizontal" ? (
            <div className="flex flex-wrap gap-3 items-end justify-center">
              <AnimatePresence>
                {perServerLoad.map((l, i) => {
                  const pct = Math.min(100, (l / PER_SERVER) * 100);
                  const hot = pct > 99;
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <div className="w-12 h-28 rounded-md border border-border bg-surface/60 relative overflow-hidden">
                        <motion.div
                          className="absolute bottom-0 left-0 right-0"
                          style={{ backgroundColor: hot ? "#ef4444" : ACCENT }}
                          animate={{ height: `${pct}%` }}
                          transition={{ type: "spring", stiffness: 120, damping: 18 }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-text-secondary">srv{i + 1}</span>
                      <span className="text-[10px] font-mono" style={{ color: hot ? "#ef4444" : "#9ca3af" }}>
                        {Math.round(l)}
                      </span>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <motion.div
                layout
                className="rounded-lg border flex items-center justify-center relative overflow-hidden"
                style={{ width: 120 + tier * 26, height: 110 + tier * 22, borderColor: overloaded ? "#ef4444" : ACCENT }}
              >
                <motion.div
                  className="absolute bottom-0 left-0 right-0"
                  style={{ backgroundColor: overloaded ? "#ef4444" : ACCENT, opacity: 0.25 }}
                  animate={{ height: `${utilization}%` }}
                  transition={{ type: "spring", stiffness: 120, damping: 18 }}
                />
                <span className="relative text-xs font-mono text-text-primary">
                  {TIERS[tier].name}
                </span>
              </motion.div>
              {atCeiling && (
                <span className="text-[11px] font-mono text-yellow-400">⚠ Largest instance available — no more room to scale up</span>
              )}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat label="Capacity" value={`${capacity} r/s`} color="#3b82f6" />
          <Stat label="Utilization" value={`${utilization}%`} color={utilization > 90 ? "#ef4444" : "#22c55e"} />
          <Stat label="Dropped" value={`${dropped} r/s`} color={dropped > 0 ? "#ef4444" : "#6b7280"} />
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          {mode === "horizontal"
            ? "Add stateless instances behind a load balancer — capacity grows almost linearly. The only ceiling is your budget and shared dependencies (DB, cache)."
            : atCeiling
            ? "Scaling up hits a hard ceiling: there is a biggest machine. Past it you MUST scale out. Vertical scaling also means a single point of failure."
            : "Scaling up swaps in a bigger machine — simple, but bounded by the largest box available and you reboot to resize."}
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
