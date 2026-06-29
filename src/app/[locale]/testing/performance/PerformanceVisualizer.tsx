"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#a855f7";
const CAPACITY = 150; // VUs the system handles before saturating
const BASE_MS = 45;

export default function PerformanceVisualizer() {
  const [vus, setVus] = useState(80);

  const { rps, p95, errors, state } = useMemo(() => {
    const effective = Math.min(vus, CAPACITY);
    const rps = Math.round(effective * 20 * (vus > CAPACITY ? Math.max(0.6, 1 - (vus - CAPACITY) / 600) : 1));
    const p95 =
      vus <= CAPACITY
        ? Math.round(BASE_MS + (vus / CAPACITY) * 45)
        : Math.round(BASE_MS + 45 + Math.pow(vus - CAPACITY, 1.55) * 0.9);
    const errors = vus <= CAPACITY ? 0 : Math.min(75, Math.round(((vus - CAPACITY) / CAPACITY) * 45));
    const state = vus <= CAPACITY * 0.75 ? "healthy" : vus <= CAPACITY ? "knee" : "saturated";
    return { rps, p95, errors, state };
  }, [vus]);

  const stateMeta =
    state === "healthy"
      ? { color: "#22c55e", label: "Healthy — latency flat, throughput scales linearly" }
      : state === "knee"
      ? { color: "#eab308", label: "Approaching the knee — latency starting to rise" }
      : { color: "#ef4444", label: "Saturated — latency spikes, throughput plateaus, errors climb" };

  return (
    <Panel title="Load Test — Find the Breaking Point" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-text-secondary">
            <span>Virtual Users (concurrent load)</span>
            <span style={{ color: stateMeta.color }}>{vus} VUs</span>
          </div>
          <input
            type="range"
            min={10}
            max={400}
            step={10}
            value={vus}
            onChange={(e) => setVus(Number(e.target.value))}
            className="w-full accent-purple-500"
          />
          <div className="flex justify-between text-[9px] font-mono text-text-secondary">
            <span>10</span>
            <span className="text-yellow-400">↑ capacity ≈ {CAPACITY} VUs</span>
            <span>400</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Metric label="Throughput" value={`${rps}`} unit="req/s" color={state === "saturated" ? "#ef4444" : "#22c55e"} max={3000} raw={rps} />
          <Metric label="p95 latency" value={`${p95}`} unit="ms" color={p95 > 250 ? "#ef4444" : p95 > 100 ? "#eab308" : "#22c55e"} max={600} raw={p95} />
          <Metric label="Error rate" value={`${errors}`} unit="%" color={errors > 0 ? "#ef4444" : "#22c55e"} max={75} raw={errors} />
        </div>

        <motion.div
          key={state}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border px-3 py-2 text-xs font-mono"
          style={{ borderColor: stateMeta.color, backgroundColor: `${stateMeta.color}12`, color: stateMeta.color }}
        >
          {state === "healthy" ? "✓ " : state === "knee" ? "⚠ " : "✗ "}
          {stateMeta.label}
        </motion.div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          A load test ramps concurrent virtual users and watches throughput, latency, and errors. Below capacity, adding users adds throughput and latency stays flat. Past the "knee," the system saturates: throughput plateaus, latency spikes, and errors appear. Finding that breaking point — and setting baselines/SLOs below it — is the whole point. Tools like k6 and JMeter automate this and fail the build if p95 regresses.
        </p>
      </div>
    </Panel>
  );
}

function Metric({ label, value, unit, color, max, raw }: { label: string; value: string; unit: string; color: string; max: number; raw: number }) {
  const pct = Math.min(100, (raw / max) * 100);
  return (
    <div className="rounded-lg border border-border bg-surface/40 p-3">
      <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">{label}</div>
      <div className="text-lg font-mono font-bold" style={{ color }}>
        {value}
        <span className="text-[10px] text-text-secondary ml-1">{unit}</span>
      </div>
      <div className="h-1.5 rounded-full bg-black/40 overflow-hidden mt-1.5">
        <motion.div className="h-full rounded-full" style={{ backgroundColor: color }} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
      </div>
    </div>
  );
}
