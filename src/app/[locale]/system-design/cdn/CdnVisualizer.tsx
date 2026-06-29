"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#06b6d4";

const ASSET = "/static/app.js";

interface Edge {
  id: string;
  city: string;
  cached: boolean;
  latency: number; // edge round-trip when cached
}

const INITIAL: Edge[] = [
  { id: "us", city: "US-East", cached: false, latency: 12 },
  { id: "eu", city: "EU-West", cached: false, latency: 14 },
  { id: "ap", city: "Asia-Pac", cached: false, latency: 18 },
];

const ORIGIN_LATENCY = 130; // round trip to origin on a miss

export default function CdnVisualizer() {
  const [edges, setEdges] = useState<Edge[]>(INITIAL);
  const [active, setActive] = useState<string | null>(null);
  const [hitOrigin, setHitOrigin] = useState(false);
  const [result, setResult] = useState<{ city: string; hit: boolean; ms: number } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const reset = useCallback(() => {
    setEdges(INITIAL.map((e) => ({ ...e, cached: false })));
    setActive(null);
    setHitOrigin(false);
    setResult(null);
    setLog([]);
  }, []);

  const purge = useCallback(() => {
    setEdges((prev) => prev.map((e) => ({ ...e, cached: false })));
    setLog((l) => ["⟳ PURGE — all edge caches invalidated, next requests miss", ...l].slice(0, 6));
    setResult(null);
  }, []);

  const request = useCallback(
    async (edgeId: string) => {
      if (busy) return;
      setBusy(true);
      setResult(null);
      setActive(edgeId);
      const edge = edges.find((e) => e.id === edgeId)!;
      await sleep(350);
      if (edge.cached) {
        setLog((l) => [`✓ ${edge.city}: HIT — served from edge in ${edge.latency}ms`, ...l].slice(0, 6));
        setResult({ city: edge.city, hit: true, ms: edge.latency });
      } else {
        setHitOrigin(true);
        setLog((l) => [`✗ ${edge.city}: MISS — fetching from origin (+${ORIGIN_LATENCY}ms)`, ...l].slice(0, 6));
        await sleep(750);
        setHitOrigin(false);
        setEdges((prev) => prev.map((e) => (e.id === edgeId ? { ...e, cached: true } : e)));
        setLog((l) => [`  ↳ ${edge.city}: cached at edge — future requests will HIT`, ...l].slice(0, 6));
        setResult({ city: edge.city, hit: false, ms: edge.latency + ORIGIN_LATENCY });
      }
      setActive(null);
      setBusy(false);
    },
    [edges, busy]
  );

  return (
    <Panel title="CDN: Edge Caching & Origin Fetch" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-mono text-text-secondary mr-1">Request {ASSET} from:</span>
          {edges.map((e) => (
            <Button key={e.id} variant="secondary" size="sm" onClick={() => request(e.id)} disabled={busy}>
              {e.city}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={purge} disabled={busy}>
            ⟳ Purge
          </Button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          {/* Edges row */}
          <div className="grid grid-cols-3 gap-3 mb-3">
            {edges.map((e) => {
              const isActive = active === e.id;
              return (
                <motion.div
                  key={e.id}
                  animate={isActive ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                  className="rounded-lg border p-2.5 text-center"
                  style={{
                    borderColor: isActive ? ACCENT : e.cached ? `${ACCENT}50` : "#374151",
                    backgroundColor: e.cached ? `${ACCENT}10` : "#1a1a1a",
                  }}
                >
                  <div className="text-xs font-mono font-semibold text-text-primary">📍 {e.city}</div>
                  <div className="text-[10px] font-mono text-text-secondary mt-0.5">edge PoP</div>
                  <div
                    className="text-[10px] font-mono mt-1 px-1.5 py-0.5 rounded inline-block"
                    style={{
                      backgroundColor: e.cached ? "#22c55e20" : "#37415130",
                      color: e.cached ? "#22c55e" : "#6b7280",
                    }}
                  >
                    {e.cached ? `cached · ${e.latency}ms` : "empty"}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* link to origin */}
          <div className="flex items-center justify-center my-1">
            <motion.div
              animate={hitOrigin ? { opacity: [0.3, 1, 0.3] } : { opacity: 0.3 }}
              transition={{ duration: 0.8, repeat: hitOrigin ? Infinity : 0 }}
              className="text-text-secondary text-lg"
            >
              ↕
            </motion.div>
          </div>

          {/* Origin */}
          <div
            className="rounded-lg border p-2.5 text-center transition-colors"
            style={{ borderColor: hitOrigin ? "#a855f7" : "#374151", backgroundColor: hitOrigin ? "#a855f715" : "#1a1a1a" }}
          >
            <div className="text-xs font-mono font-semibold" style={{ color: hitOrigin ? "#a855f7" : "#e5e7eb" }}>
              🗄 Origin Server
            </div>
            <div className="text-[10px] font-mono text-text-secondary">far away · {ORIGIN_LATENCY}ms round trip</div>
          </div>

          {/* result */}
          <div className="mt-3 h-6 text-center">
            <AnimatePresence mode="wait">
              {result && (
                <motion.span
                  key={result.city + result.ms}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs font-mono font-bold"
                  style={{ color: result.hit ? "#22c55e" : "#eab308" }}
                >
                  {result.hit ? "HIT" : "MISS"} · delivered in {result.ms}ms
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          The first request to each edge MISSES and pays the full origin round-trip ({ORIGIN_LATENCY}ms) — but it caches the asset there. Every later request to that region is a HIT served in ~15ms. The CDN trades one slow fetch for many fast ones, and offloads the origin. Purge to invalidate (e.g. after a deploy).
        </p>
      </div>
    </Panel>
  );
}
