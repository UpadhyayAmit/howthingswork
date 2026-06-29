"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";
const SHARD_COUNT = 3;

const KEYS = ["user:42", "user:88", "order:7", "order:13", "cart:5", "cart:21"];

// deterministic tiny hash → shard index
function hashKey(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % SHARD_COUNT;
}

interface Shard {
  primaryHealthy: boolean;
  primaryVal: number;
  replicaVal: number; // lags behind primary during replication
}

export default function ShardingVisualizer() {
  const [shards, setShards] = useState<Shard[]>(
    Array.from({ length: SHARD_COUNT }, () => ({ primaryHealthy: true, primaryVal: 0, replicaVal: 0 }))
  );
  const [target, setTarget] = useState<number | null>(null);
  const [replicating, setReplicating] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);

  const reset = useCallback(() => {
    setShards(Array.from({ length: SHARD_COUNT }, () => ({ primaryHealthy: true, primaryVal: 0, replicaVal: 0 })));
    setTarget(null);
    setReplicating(null);
    setLog([]);
  }, []);

  const write = useCallback(
    async (key: string) => {
      if (running) return;
      setRunning(true);
      const idx = hashKey(key);
      setTarget(idx);
      const healthy = shards[idx].primaryHealthy;
      if (!healthy) {
        setLog((l) => [`✗ write "${key}" → shard ${idx}: primary DOWN, write rejected`, ...l].slice(0, 7));
        await sleep(500);
        setTarget(null);
        setRunning(false);
        return;
      }
      const v = shards[idx].primaryVal + 1;
      setLog((l) => [`→ hash("${key}") % ${SHARD_COUNT} = shard ${idx} → write v${v} to PRIMARY`, ...l].slice(0, 7));
      setShards((prev) => prev.map((s, i) => (i === idx ? { ...s, primaryVal: v } : s)));
      await sleep(600);
      // async replication
      setReplicating(idx);
      setLog((l) => [`   ⇉ replicating v${v} to replicas (lag window — replicas serve v${v - 1})`, ...l].slice(0, 7));
      await sleep(900);
      setShards((prev) => prev.map((s, i) => (i === idx ? { ...s, replicaVal: v } : s)));
      setReplicating(null);
      setTarget(null);
      setRunning(false);
    },
    [shards, running]
  );

  const failover = useCallback(
    async (idx: number) => {
      if (running) return;
      const down = shards[idx].primaryHealthy;
      if (down) {
        setShards((prev) => prev.map((s, i) => (i === idx ? { ...s, primaryHealthy: false } : s)));
        setLog((l) => [`💥 shard ${idx} primary failed — promoting replica (has v${shards[idx].replicaVal})`, ...l].slice(0, 7));
        await sleep(700);
        // promote: replica becomes primary; its value is whatever replicated so far
        setShards((prev) =>
          prev.map((s, i) => (i === idx ? { ...s, primaryHealthy: true, primaryVal: s.replicaVal } : s))
        );
        setLog((l) => [`✓ shard ${idx}: replica promoted to primary (now serving v${shards[idx].replicaVal})`, ...l].slice(0, 7));
      }
    },
    [shards, running]
  );

  return (
    <Panel title="Sharding + Primary/Replica Replication" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-mono text-text-secondary mr-1">Write key:</span>
          {KEYS.map((k) => (
            <Button key={k} variant="secondary" size="sm" onClick={() => write(k)} disabled={running}>
              {k}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={reset} disabled={running}>
            Reset
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {shards.map((s, idx) => {
            const isTarget = target === idx;
            const isRepl = replicating === idx;
            return (
              <motion.div
                key={idx}
                animate={isTarget ? { scale: [1, 1.02, 1] } : { scale: 1 }}
                className="rounded-lg border bg-black/30 p-3"
                style={{ borderColor: isTarget ? ACCENT : "#374151" }}
              >
                <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">
                  Shard {idx} · keys where hash%{SHARD_COUNT}={idx}
                </div>
                {/* Primary */}
                <div
                  className="rounded-md border p-2 mb-2 flex items-center justify-between"
                  style={{
                    borderColor: !s.primaryHealthy ? "#ef444460" : isTarget ? ACCENT : "#22c55e50",
                    backgroundColor: !s.primaryHealthy ? "#ef444410" : "#1a1a1a",
                    opacity: s.primaryHealthy ? 1 : 0.6,
                  }}
                >
                  <span className="text-xs font-mono">
                    <span style={{ color: s.primaryHealthy ? "#22c55e" : "#ef4444" }}>● PRIMARY</span>
                    <span className="text-text-secondary"> v{s.primaryVal}</span>
                  </span>
                  <button
                    onClick={() => failover(idx)}
                    disabled={running || !s.primaryHealthy}
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-red-500/40 text-red-400 disabled:opacity-40"
                  >
                    kill
                  </button>
                </div>
                {/* Replicas */}
                <div className="grid grid-cols-2 gap-2">
                  {[0, 1].map((r) => (
                    <motion.div
                      key={r}
                      animate={isRepl ? { borderColor: [ACCENT, "#374151"] } : {}}
                      transition={{ duration: 0.5, repeat: isRepl ? Infinity : 0 }}
                      className="rounded-md border p-1.5 text-center"
                      style={{ borderColor: "#374151", backgroundColor: "#141414" }}
                    >
                      <div className="text-[9px] font-mono text-cyan-400">REPLICA</div>
                      <div className="text-[11px] font-mono text-text-secondary">v{s.replicaVal}</div>
                    </motion.div>
                  ))}
                </div>
                {s.replicaVal < s.primaryVal && (
                  <div className="text-[9px] font-mono text-yellow-400 mt-1.5">replication lag: replicas behind by {s.primaryVal - s.replicaVal}</div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Log */}
        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[120px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Replication Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">Write a key — watch it route to one shard, hit the primary, then replicate…</span>
          ) : (
            log.map((line, i) => (
              <div
                key={i}
                className={
                  line.startsWith("✗") || line.startsWith("💥")
                    ? "text-red-400"
                    : line.startsWith("✓")
                    ? "text-green-400"
                    : line.startsWith("→")
                    ? "text-purple-300"
                    : "text-yellow-300"
                }
              >
                {line}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Each key is owned by exactly one shard (chosen by hashing the key). Writes go to that shard's primary, then replicate asynchronously — during the lag window a replica read returns stale data (eventual consistency). Kill a primary to watch a replica get promoted (and notice it only has what replicated before the crash).
        </p>
      </div>
    </Panel>
  );
}
