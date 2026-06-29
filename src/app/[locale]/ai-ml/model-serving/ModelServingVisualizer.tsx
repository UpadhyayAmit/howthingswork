"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#3b82f6";

type Precision = "FP32" | "FP16" | "INT8" | "INT4";

const PREC: Record<Precision, { sizeGB: number; baseMs: number; quality: number }> = {
  FP32: { sizeGB: 28, baseMs: 120, quality: 100 },
  FP16: { sizeGB: 14, baseMs: 80, quality: 99 },
  INT8: { sizeGB: 7, baseMs: 55, quality: 97 },
  INT4: { sizeGB: 3.5, baseMs: 45, quality: 93 },
};

export default function ModelServingVisualizer() {
  const [prec, setPrec] = useState<Precision>("FP16");
  const [batch, setBatch] = useState(8);

  const { sizeGB, baseMs, quality } = PREC[prec];
  const { batchLatency, throughput } = useMemo(() => {
    const batchLatency = Math.round(baseMs * (1 + (batch - 1) * 0.12));
    const throughput = Math.round(batch / (batchLatency / 1000));
    return { batchLatency, throughput };
  }, [baseMs, batch]);

  const fitsGpu = sizeGB <= 24; // a single 24GB GPU

  return (
    <Panel title="Model Serving — Quantization & Batching" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-mono text-text-secondary mr-1">precision:</span>
          {(Object.keys(PREC) as Precision[]).map((p) => (
            <button
              key={p}
              onClick={() => setPrec(p)}
              className="px-2.5 py-1 rounded-md text-[11px] font-mono border transition-all"
              style={{
                borderColor: prec === p ? ACCENT : "#374151",
                backgroundColor: prec === p ? `${ACCENT}20` : "transparent",
                color: prec === p ? ACCENT : "#9ca3af",
              }}
            >
              {p}
            </button>
          ))}
        </div>

        <div>
          <div className="flex justify-between text-xs font-mono text-text-secondary mb-1">
            <span>batch size (requests served together)</span>
            <span style={{ color: ACCENT }}>{batch}</span>
          </div>
          <input type="range" min={1} max={32} step={1} value={batch} onChange={(e) => setBatch(Number(e.target.value))} className="w-full accent-blue-500" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="Model size" value={`${sizeGB}`} unit="GB" color={fitsGpu ? "#22c55e" : "#ef4444"} />
          <Stat label="Batch latency" value={`${batchLatency}`} unit="ms" color={batchLatency > 200 ? "#eab308" : "#22c55e"} />
          <Stat label="Throughput" value={`${throughput}`} unit="req/s" color={ACCENT} />
          <Stat label="Quality" value={`${quality}`} unit="%" color={quality >= 97 ? "#22c55e" : "#eab308"} />
        </div>

        <div
          className="rounded-lg border px-3 py-2 text-xs font-mono"
          style={{ borderColor: fitsGpu ? "#22c55e60" : "#ef444460", backgroundColor: fitsGpu ? "#22c55e10" : "#ef444410", color: fitsGpu ? "#22c55e" : "#ef4444" }}
        >
          {fitsGpu ? `✓ ${sizeGB}GB fits on a single 24GB GPU` : `✗ ${sizeGB}GB exceeds a 24GB GPU — needs quantization or multiple GPUs`}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Serving a trained model efficiently is its own engineering problem. Quantization shrinks weights from FP32 → FP16 → INT8 → INT4, cutting memory and latency for a small quality hit — often the difference between fitting on one GPU or not. Batching groups concurrent requests so the GPU does more work per pass, trading a little latency for much higher throughput. The job is to hit your latency budget and quality bar at the lowest cost.
        </p>
      </div>
    </Panel>
  );
}

function Stat({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface/40 py-2 px-2 text-center">
      <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">{label}</div>
      <div className="text-base font-mono font-bold" style={{ color }}>
        {value}
        <span className="text-[10px] text-text-secondary ml-0.5">{unit}</span>
      </div>
    </div>
  );
}
