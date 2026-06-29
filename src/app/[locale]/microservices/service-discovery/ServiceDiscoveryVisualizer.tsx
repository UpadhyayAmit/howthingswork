"use client";

import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#06b6d4";

interface Instance {
  id: number;
  port: number;
  healthy: boolean;
}

type Mode = "server" | "client";

export default function ServiceDiscoveryVisualizer() {
  const [instances, setInstances] = useState<Instance[]>([
    { id: 1, port: 5001, healthy: true },
    { id: 2, port: 5002, healthy: true },
  ]);
  const [mode, setMode] = useState<Mode>("server");
  const [querying, setQuerying] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const nextPort = useRef(5003);
  const rr = useRef(0);

  const register = () => {
    if (instances.length >= 5) return;
    const port = nextPort.current++;
    setInstances((p) => [...p, { id: port, port, healthy: true }]);
    setLog((l) => [`+ instance :${port} registered with the registry (heartbeat started)`, ...l].slice(0, 6));
  };

  const kill = (id: number) => {
    setInstances((p) => p.map((i) => (i.id === id ? { ...i, healthy: false } : i)));
    setLog((l) => [`✗ instance :${id} stopped heartbeat → registry marks it unhealthy & deregisters`, ...l].slice(0, 6));
    // auto-remove after a moment (TTL expiry)
    setTimeout(() => setInstances((p) => p.filter((i) => i.id !== id)), 1500);
  };

  const call = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setChosen(null);
    const healthy = instances.filter((i) => i.healthy);
    const newLog = [`→ caller wants "orders-service"`];
    setLog([...newLog]);
    await sleep(350);
    setQuerying(true);
    newLog.push(
      mode === "server"
        ? "  load balancer queries the registry for healthy instances"
        : "  client queries the registry directly for healthy instances"
    );
    setLog([...newLog]);
    await sleep(600);
    setQuerying(false);
    if (healthy.length === 0) {
      newLog.push("  ✗ registry returns 0 healthy instances → call fails");
      setLog([...newLog]);
      setBusy(false);
      return;
    }
    const pick = healthy[rr.current % healthy.length];
    rr.current += 1;
    setChosen(pick.id);
    newLog.push(`  registry → [${healthy.map((h) => ":" + h.port).join(", ")}]`);
    newLog.push(`  ${mode === "server" ? "LB" : "client"} picks :${pick.port} (round-robin) → request sent`);
    setLog([...newLog]);
    await sleep(700);
    setBusy(false);
  }, [instances, mode, busy]);

  return (
    <Panel title="Service Discovery & Load Balancing" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {(["server", "client"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              disabled={busy}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: mode === m ? ACCENT : "#374151",
                backgroundColor: mode === m ? `${ACCENT}20` : "transparent",
                color: mode === m ? ACCENT : "#9ca3af",
              }}
            >
              {m === "server" ? "Server-side LB" : "Client-side LB"}
            </button>
          ))}
          <Button variant="primary" size="sm" onClick={call} disabled={busy}>
            ▶ Call service
          </Button>
          <Button variant="secondary" size="sm" onClick={register} disabled={busy || instances.length >= 5}>
            + scale up
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          {/* caller + LB + registry */}
          <div className="flex items-center justify-center gap-2 mb-4 text-xs font-mono">
            <Box label="Caller" color="#3b82f6" />
            <span className="text-text-secondary">→</span>
            {mode === "server" && (
              <>
                <Box label="LB" color={ACCENT} active={chosen !== null} />
                <span className="text-text-secondary">→</span>
              </>
            )}
            <motion.div
              animate={querying ? { scale: [1, 1.05, 1] } : { scale: 1 }}
              className="rounded-lg border px-3 py-2 text-center"
              style={{ borderColor: querying ? ACCENT : "#374151", backgroundColor: querying ? `${ACCENT}15` : "#1a1a1a" }}
            >
              <div className="font-bold" style={{ color: ACCENT }}>📖 Registry</div>
              <div className="text-[9px] text-text-secondary">Consul / Eureka</div>
            </motion.div>
          </div>

          {/* instances */}
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2 text-center">
            orders-service instances
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <AnimatePresence>
              {instances.map((inst) => {
                const isChosen = chosen === inst.id;
                return (
                  <motion.div
                    key={inst.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="rounded-lg border p-2 text-center w-[92px]"
                    style={{
                      borderColor: !inst.healthy ? "#ef444460" : isChosen ? ACCENT : "#22c55e50",
                      backgroundColor: isChosen ? `${ACCENT}18` : !inst.healthy ? "#ef444410" : "#1a1a1a",
                      opacity: inst.healthy ? 1 : 0.6,
                    }}
                  >
                    <div className="text-[11px] font-mono text-text-primary">:{inst.port}</div>
                    <div className="text-[9px] font-mono" style={{ color: inst.healthy ? "#22c55e" : "#ef4444" }}>
                      {inst.healthy ? "● healthy" : "✗ down"}
                    </div>
                    <button
                      onClick={() => kill(inst.id)}
                      disabled={busy || !inst.healthy}
                      className="mt-1 text-[9px] font-mono px-1.5 py-0.5 rounded border border-red-500/40 text-red-400 disabled:opacity-40 w-full"
                    >
                      kill
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[120px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Discovery Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">Call the service, then kill an instance and call again — the registry stops handing out the dead one…</span>
          ) : (
            log.map((line, i) => (
              <div
                key={i}
                className={line.includes("✗") ? "text-red-400" : line.startsWith("+") ? "text-green-400" : line.startsWith("→") ? "text-blue-300 font-bold" : "text-cyan-300"}
              >
                {line}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Instances come and go (autoscaling, crashes, deploys), so their addresses can't be hard-coded. Each instance registers with a service registry and sends heartbeats; callers ask the registry for the current healthy set and load-balance across it. Server-side LB queries the registry for you; client-side LB has the caller query and choose directly. Kill an instance — it stops getting heartbeats and is removed from results.
        </p>
      </div>
    </Panel>
  );
}

function Box({ label, color, active }: { label: string; color: string; active?: boolean }) {
  return (
    <div
      className="rounded-lg border px-3 py-2 text-center"
      style={{ borderColor: active ? color : "#374151", backgroundColor: active ? `${color}18` : "#1a1a1a" }}
    >
      <span className="font-bold" style={{ color }}>
        {label}
      </span>
    </div>
  );
}
