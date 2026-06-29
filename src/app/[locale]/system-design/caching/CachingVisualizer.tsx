"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#eab308";
const CAPACITY = 4; // LRU slots

const KEYS = ["user:1", "user:2", "post:7", "post:9", "cart:3"];

interface Entry {
  key: string;
  lastUsed: number;
}

export default function CachingVisualizer() {
  const [cache, setCache] = useState<Entry[]>([]);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [phase, setPhase] = useState<string>("");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);

  const reset = useCallback(() => {
    setCache([]);
    setHits(0);
    setMisses(0);
    setPhase("");
    setActiveKey(null);
    setClock(0);
  }, []);

  const read = useCallback(
    async (key: string) => {
      if (running) return;
      setRunning(true);
      setActiveKey(key);
      const now = clock + 1;
      setClock(now);

      const inCache = cache.some((e) => e.key === key);
      if (inCache) {
        setPhase(`HIT — "${key}" served from cache (~1ms)`);
        setHits((h) => h + 1);
        await sleep(500);
        setCache((prev) => prev.map((e) => (e.key === key ? { ...e, lastUsed: now } : e)));
      } else {
        setPhase(`MISS — "${key}" not cached → querying database (~80ms)`);
        setMisses((m) => m + 1);
        await sleep(800);
        setPhase(`Populating cache with "${key}" (cache-aside write)`);
        setCache((prev) => {
          let next = [...prev, { key, lastUsed: now }];
          if (next.length > CAPACITY) {
            // evict least-recently-used
            next = [...next].sort((a, b) => a.lastUsed - b.lastUsed).slice(1);
          }
          return next;
        });
        await sleep(500);
      }
      setActiveKey(null);
      setPhase("");
      setRunning(false);
    },
    [cache, clock, running]
  );

  const total = hits + misses;
  const ratio = total === 0 ? 0 : Math.round((hits / total) * 100);
  const lruKey = cache.length > 0 ? [...cache].sort((a, b) => a.lastUsed - b.lastUsed)[0].key : null;

  return (
    <Panel title="Cache-Aside with LRU Eviction" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-mono text-text-secondary mr-1">Read key:</span>
          {KEYS.map((k) => (
            <Button key={k} variant="secondary" size="sm" onClick={() => read(k)} disabled={running}>
              {k}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={reset} disabled={running}>
            Reset
          </Button>
        </div>

        {/* Flow */}
        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-between gap-3">
            {/* App */}
            <Node label="App" sub="client" active={!!activeKey} color="#3b82f6" />
            <Arrow active={!!activeKey} />
            {/* Cache */}
            <div className="flex-1">
              <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2 text-center">
                Cache · {cache.length}/{CAPACITY} slots
              </div>
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: CAPACITY }).map((_, i) => {
                  const e = cache[i];
                  const isActive = e && e.key === activeKey;
                  const isLru = e && e.key === lruKey && cache.length === CAPACITY;
                  return (
                    <div
                      key={i}
                      className="h-12 rounded-md border flex items-center justify-center text-[11px] font-mono px-1 text-center"
                      style={{
                        borderColor: isActive ? ACCENT : isLru ? "#ef444460" : "#374151",
                        backgroundColor: isActive ? `${ACCENT}20` : e ? "#1a1a1a" : "transparent",
                        color: isActive ? ACCENT : e ? "#e5e7eb" : "#4b5563",
                      }}
                    >
                      <AnimatePresence mode="wait">
                        {e ? (
                          <motion.span
                            key={e.key}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                          >
                            {e.key}
                            {isLru && <span className="block text-[8px] text-red-400">next evict</span>}
                          </motion.span>
                        ) : (
                          <span className="text-text-secondary/40">empty</span>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
            <Arrow active={phase.includes("database") || phase.includes("Populating")} />
            {/* DB */}
            <Node label="DB" sub="origin" active={phase.includes("database") || phase.includes("Populating")} color="#a855f7" />
          </div>

          <div className="mt-4 h-6 text-center">
            <AnimatePresence mode="wait">
              {phase && (
                <motion.span
                  key={phase}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs font-mono"
                  style={{ color: phase.startsWith("HIT") ? "#22c55e" : phase.startsWith("MISS") ? "#ef4444" : ACCENT }}
                >
                  {phase}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat label="Hits" value={String(hits)} color="#22c55e" />
          <Stat label="Misses" value={String(misses)} color="#ef4444" />
          <Stat label="Hit Ratio" value={`${ratio}%`} color={ratio >= 70 ? "#22c55e" : ratio >= 40 ? "#eab308" : "#ef4444"} />
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Read the same key twice — the second read is a HIT (no DB trip). Fill all {CAPACITY} slots, then read a new key: the least-recently-used entry is evicted. A high hit ratio is the whole point of caching.
        </p>
      </div>
    </Panel>
  );
}

function Node({ label, sub, active, color }: { label: string; sub: string; active: boolean; color: string }) {
  return (
    <motion.div
      animate={active ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      className="rounded-lg border px-3 py-2 text-center flex-shrink-0"
      style={{ borderColor: active ? color : "#374151", backgroundColor: active ? `${color}18` : "#1a1a1a" }}
    >
      <div className="text-xs font-mono font-bold" style={{ color: active ? color : "#e5e7eb" }}>
        {label}
      </div>
      <div className="text-[9px] font-mono text-text-secondary">{sub}</div>
    </motion.div>
  );
}

function Arrow({ active }: { active: boolean }) {
  return (
    <motion.div
      className="text-lg flex-shrink-0"
      animate={active ? { opacity: [0.3, 1, 0.3], x: [0, 3, 0] } : { opacity: 0.3 }}
      transition={{ duration: 0.9, repeat: active ? Infinity : 0 }}
      style={{ color: active ? "#eab308" : "#4b5563" }}
    >
      ⇄
    </motion.div>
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
