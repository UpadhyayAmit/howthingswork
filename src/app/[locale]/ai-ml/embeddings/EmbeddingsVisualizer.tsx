"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#06b6d4";

interface Item {
  label: string;
  x: number;
  y: number;
  group: string;
}

// a 2D "projection" of an embedding space — semantically similar items cluster
const ITEMS: Item[] = [
  { label: "king", x: 70, y: 60, group: "royalty" },
  { label: "queen", x: 100, y: 90, group: "royalty" },
  { label: "prince", x: 55, y: 100, group: "royalty" },
  { label: "dog", x: 250, y: 70, group: "animals" },
  { label: "cat", x: 280, y: 100, group: "animals" },
  { label: "puppy", x: 240, y: 110, group: "animals" },
  { label: "car", x: 160, y: 230, group: "vehicles" },
  { label: "truck", x: 190, y: 250, group: "vehicles" },
  { label: "bicycle", x: 130, y: 250, group: "vehicles" },
];

const GROUP_COLOR: Record<string, string> = { royalty: "#a855f7", animals: "#10b981", vehicles: "#f59e0b" };

export default function EmbeddingsVisualizer() {
  const [query, setQuery] = useState("king");

  const ranked = useMemo(() => {
    const q = ITEMS.find((i) => i.label === query)!;
    const maxD = 350;
    return ITEMS.filter((i) => i.label !== query)
      .map((i) => {
        const d = Math.hypot(i.x - q.x, i.y - q.y);
        return { ...i, sim: Math.max(0, 1 - d / maxD) };
      })
      .sort((a, b) => b.sim - a.sim);
  }, [query]);

  const q = ITEMS.find((i) => i.label === query)!;
  const neighbors = ranked.slice(0, 3).map((r) => r.label);

  return (
    <Panel title="Embeddings — Meaning as Position in Vector Space" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-xs font-mono text-text-secondary mr-1">query:</span>
          {ITEMS.map((i) => (
            <button
              key={i.label}
              onClick={() => setQuery(i.label)}
              className="px-2 py-1 rounded-md text-[11px] font-mono border transition-all"
              style={{
                borderColor: query === i.label ? ACCENT : "#374151",
                backgroundColor: query === i.label ? `${ACCENT}20` : "transparent",
                color: query === i.label ? ACCENT : "#9ca3af",
              }}
            >
              {i.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* scatter */}
          <div className="rounded-lg border border-border bg-black/30 p-2">
            <svg viewBox="0 0 340 300" className="w-full" style={{ maxHeight: 280 }}>
              {/* lines to nearest neighbors */}
              {ranked.slice(0, 3).map((r) => (
                <line key={r.label} x1={q.x} y1={q.y} x2={r.x} y2={r.y} stroke={ACCENT} strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="3 3" />
              ))}
              {ITEMS.map((i) => {
                const isQuery = i.label === query;
                const isNeighbor = neighbors.includes(i.label);
                return (
                  <g key={i.label}>
                    <motion.circle
                      cx={i.x}
                      cy={i.y}
                      r={isQuery ? 9 : 6}
                      fill={isQuery ? ACCENT : GROUP_COLOR[i.group]}
                      fillOpacity={isQuery ? 1 : isNeighbor ? 0.9 : 0.45}
                      stroke={isQuery ? "#fff" : isNeighbor ? ACCENT : "none"}
                      strokeWidth={isQuery ? 2 : isNeighbor ? 1.5 : 0}
                      animate={isQuery ? { scale: [1, 1.2, 1] } : {}}
                      style={{ transformOrigin: `${i.x}px ${i.y}px` }}
                    />
                    <text x={i.x} y={i.y - 11} textAnchor="middle" fontSize="9" fontFamily="monospace" fill={isQuery ? "#fff" : "#9ca3af"}>
                      {i.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* similarity ranking */}
          <div className="rounded-lg border border-border bg-black/30 p-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">
              nearest neighbors to &quot;{query}&quot;
            </div>
            <div className="space-y-1.5">
              {ranked.map((r, i) => (
                <div key={r.label} className="flex items-center gap-2">
                  <span className="text-[11px] font-mono w-14 text-text-secondary">{r.label}</span>
                  <div className="flex-1 h-2.5 rounded-full bg-black/40 overflow-hidden">
                    <motion.div className="h-full rounded-full" style={{ backgroundColor: i < 3 ? ACCENT : "#374151" }} animate={{ width: `${r.sim * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
                  </div>
                  <span className="text-[10px] font-mono w-9 text-right" style={{ color: i < 3 ? ACCENT : "#6b7280" }}>
                    {r.sim.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="text-[10px] font-mono text-text-secondary mt-2">top-3 = what a vector DB returns for k=3</div>
          </div>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          An embedding model turns text into a vector (hundreds–thousands of numbers) where semantically similar things land close together. Similarity search just finds the nearest vectors — by cosine similarity in the real high-dimensional space (shown here projected to 2D). This is the engine behind semantic search, recommendations, and RAG; vector databases (pgvector, Pinecone, Qdrant, Milvus) index millions of vectors for fast approximate nearest-neighbor lookups.
        </p>
      </div>
    </Panel>
  );
}
