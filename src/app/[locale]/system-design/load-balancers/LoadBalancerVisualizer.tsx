"use client";

import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#06b6d4";

type Algo = "round-robin" | "least-conn" | "ip-hash" | "weighted";

interface Server {
  id: string;
  name: string;
  weight: number;
  conns: number;
  total: number;
  healthy: boolean;
}

const INITIAL: Server[] = [
  { id: "a", name: "srv-A", weight: 3, conns: 0, total: 0, healthy: true },
  { id: "b", name: "srv-B", weight: 1, conns: 0, total: 0, healthy: true },
  { id: "c", name: "srv-C", weight: 1, conns: 0, total: 0, healthy: true },
];

const ALGOS: { id: Algo; label: string; hint: string }[] = [
  { id: "round-robin", label: "Round Robin", hint: "Each healthy server in turn — simple and even when requests are uniform." },
  { id: "least-conn", label: "Least Connections", hint: "Route to whoever has the fewest active connections — best for uneven request durations." },
  { id: "ip-hash", label: "IP Hash", hint: "Hash the client IP → same client always lands on the same server (poor-man's stickiness)." },
  { id: "weighted", label: "Weighted", hint: "Bigger servers (higher weight) get proportionally more traffic." },
];

export default function LoadBalancerVisualizer() {
  const [algo, setAlgo] = useState<Algo>("round-robin");
  const [servers, setServers] = useState<Server[]>(INITIAL);
  const [flying, setFlying] = useState<{ id: number; target: string } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const rrIndex = useRef(0);
  const clientIp = useRef(11);
  const reqId = useRef(0);

  const reset = useCallback(() => {
    setServers(INITIAL.map((s) => ({ ...s, conns: 0, total: 0, healthy: true })));
    setLog([]);
    setFlying(null);
    rrIndex.current = 0;
    clientIp.current = 11;
    reqId.current = 0;
  }, []);

  const pick = useCallback(
    (list: Server[], ip: number): Server | null => {
      const healthy = list.filter((s) => s.healthy);
      if (healthy.length === 0) return null;
      switch (algo) {
        case "round-robin": {
          const s = healthy[rrIndex.current % healthy.length];
          rrIndex.current += 1;
          return s;
        }
        case "least-conn":
          return [...healthy].sort((a, b) => a.conns - b.conns)[0];
        case "ip-hash":
          return healthy[ip % healthy.length];
        case "weighted": {
          const expanded = healthy.flatMap((s) => Array(s.weight).fill(s));
          const s = expanded[rrIndex.current % expanded.length];
          rrIndex.current += 1;
          return s;
        }
      }
    },
    [algo]
  );

  const sendOne = useCallback(async () => {
    const ip = clientIp.current;
    const target = pick(servers, ip);
    if (!target) {
      setLog((l) => ["✗ 503 — no healthy servers available", ...l].slice(0, 8));
      return;
    }
    const id = reqId.current++;
    setFlying({ id, target: target.id });
    setLog((l) => [`→ req #${id} (10.0.0.${ip}) → ${target.name}`, ...l].slice(0, 8));
    await sleep(420);
    setFlying(null);
    setServers((prev) => prev.map((s) => (s.id === target.id ? { ...s, conns: s.conns + 1, total: s.total + 1 } : s)));
    // connection drains a moment later
    sleep(900).then(() =>
      setServers((prev) => prev.map((s) => (s.id === target.id ? { ...s, conns: Math.max(0, s.conns - 1) } : s)))
    );
    clientIp.current = ip === 11 ? 12 : ip === 12 ? 27 : 11; // cycle a few client IPs
  }, [pick, servers]);

  const burst = useCallback(async () => {
    setRunning(true);
    for (let i = 0; i < 6; i++) {
      await sendOne();
      await sleep(120);
    }
    setRunning(false);
  }, [sendOne]);

  const toggleHealth = (id: string) =>
    setServers((prev) => prev.map((s) => (s.id === id ? { ...s, healthy: !s.healthy, conns: 0 } : s)));

  const activeAlgo = ALGOS.find((a) => a.id === algo)!;

  return (
    <Panel title="Load Balancing Algorithms" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {ALGOS.map((a) => (
            <button
              key={a.id}
              onClick={() => setAlgo(a.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: algo === a.id ? ACCENT : "#374151",
                backgroundColor: algo === a.id ? `${ACCENT}20` : "transparent",
                color: algo === a.id ? ACCENT : "#9ca3af",
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-text-secondary font-mono leading-relaxed">{activeAlgo.hint}</p>

        <div className="flex flex-wrap gap-3 items-center">
          <Button variant="primary" onClick={sendOne} disabled={running}>
            ▶ Send Request
          </Button>
          <Button variant="secondary" onClick={burst} disabled={running}>
            Burst ×6
          </Button>
          <Button variant="ghost" onClick={reset} disabled={running}>
            Reset
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* LB + servers */}
          <div className="relative rounded-lg border border-border bg-black/30 p-4">
            <div className="flex items-center justify-center mb-5">
              <div
                className="px-4 py-2 rounded-lg border font-mono text-xs"
                style={{ borderColor: ACCENT, backgroundColor: `${ACCENT}15`, color: ACCENT }}
              >
                ⚖ Load Balancer
                <span className="block text-[10px] text-text-secondary mt-0.5">{activeAlgo.label}</span>
              </div>
            </div>
            <div className="flex gap-3 justify-center">
              {servers.map((s) => {
                const isTarget = flying?.target === s.id;
                return (
                  <div key={s.id} className="flex flex-col items-center gap-1.5 w-[88px]">
                    <AnimatePresence>
                      {isTarget && (
                        <motion.div
                          initial={{ y: -34, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: ACCENT, boxShadow: `0 0 10px ${ACCENT}` }}
                        />
                      )}
                    </AnimatePresence>
                    <motion.div
                      animate={isTarget ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                      className="w-full rounded-lg border p-2 text-center"
                      style={{
                        borderColor: !s.healthy ? "#ef444460" : isTarget ? ACCENT : "#374151",
                        backgroundColor: !s.healthy ? "#ef444410" : "#1a1a1a",
                        opacity: s.healthy ? 1 : 0.55,
                      }}
                    >
                      <div className="text-xs font-mono font-semibold text-text-primary">{s.name}</div>
                      <div className="text-[10px] font-mono text-text-secondary">w={s.weight}</div>
                      <div className="my-1 text-[10px] font-mono">
                        <span style={{ color: ACCENT }}>{s.conns} active</span>
                        <span className="text-text-secondary"> · {s.total} total</span>
                      </div>
                      <button
                        onClick={() => toggleHealth(s.id)}
                        disabled={running}
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded border w-full"
                        style={{
                          borderColor: s.healthy ? "#22c55e60" : "#ef444460",
                          color: s.healthy ? "#22c55e" : "#ef4444",
                        }}
                      >
                        {s.healthy ? "● healthy" : "✗ down"}
                      </button>
                    </motion.div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Log */}
          <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[200px]">
            <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Routing Log</div>
            {log.length === 0 ? (
              <span className="text-text-secondary/50 italic">Send a request to see how the LB picks a backend…</span>
            ) : (
              log.map((line, i) => (
                <motion.div
                  key={`${line}-${i}`}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={line.startsWith("✗") ? "text-red-400" : "text-cyan-300"}
                >
                  {line}
                </motion.div>
              ))
            )}
          </div>
        </div>

        <p className="text-xs text-text-secondary font-mono">
          Tip: Mark a server "down" mid-burst — the LB's health check stops routing to it instantly. Try IP Hash and notice the same client IP always returns to the same backend.
        </p>
      </div>
    </Panel>
  );
}
