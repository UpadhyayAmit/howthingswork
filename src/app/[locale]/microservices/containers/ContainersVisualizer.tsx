"use client";

import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#3b82f6";

type Phase = "starting" | "running" | "terminating";
interface Pod {
  id: number;
  version: "v1" | "v2";
  phase: Phase;
}

export default function ContainersVisualizer() {
  const [pods, setPods] = useState<Pod[]>([
    { id: 1, version: "v1", phase: "running" },
    { id: 2, version: "v1", phase: "running" },
  ]);
  const [desired, setDesired] = useState(2);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const idRef = useRef(3);
  const busyRef = useRef(false);

  const note = (line: string) => setLog((l) => [line, ...l].slice(0, 6));

  const start = async (version: "v1" | "v2") => {
    const id = idRef.current++;
    setPods((p) => [...p, { id, version, phase: "starting" }]);
    await sleep(550);
    setPods((p) => p.map((x) => (x.id === id ? { ...x, phase: "running" } : x)));
    return id;
  };

  const remove = async (id: number) => {
    setPods((p) => p.map((x) => (x.id === id ? { ...x, phase: "terminating" } : x)));
    await sleep(500);
    setPods((p) => p.filter((x) => x.id !== id));
  };

  const guard = async (fn: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    await fn();
    busyRef.current = false;
    setBusy(false);
  };

  const scaleUp = () =>
    guard(async () => {
      setDesired((d) => d + 1);
      note(`📈 replicas: desired ↑ — scheduler starts a new Pod`);
      await start("v1");
    });

  const scaleDown = () =>
    guard(async () => {
      const running = pods.filter((p) => p.phase === "running");
      if (running.length <= 1) {
        note("⚠ won't scale below 1 replica");
        return;
      }
      setDesired((d) => Math.max(1, d - 1));
      note("📉 replicas: desired ↓ — scheduler terminates a Pod");
      await remove(running[running.length - 1].id);
    });

  const kill = (id: number) =>
    guard(async () => {
      note(`💥 Pod ${id} crashed! current < desired…`);
      await remove(id);
      await sleep(300);
      note("🔁 controller reconciles: starting a replacement Pod (self-healing)");
      await start("v1");
    });

  const rollingUpdate = useCallback(
    () =>
      guard(async () => {
        const v1 = pods.filter((p) => p.version === "v1" && p.phase === "running");
        if (v1.length === 0) {
          note("already on v2 — nothing to roll");
          return;
        }
        note("🚀 Rolling update v1 → v2 (one Pod at a time, zero downtime)");
        for (const old of v1) {
          await start("v2"); // surge a new v2 up first
          await remove(old.id); // then drain the old v1
        }
        note("✓ rollout complete — all Pods on v2");
      }),
    [pods]
  );

  const reset = () =>
    guard(async () => {
      setPods([
        { id: idRef.current++, version: "v1", phase: "running" },
        { id: idRef.current++, version: "v1", phase: "running" },
      ]);
      setDesired(2);
      setLog([]);
    });

  const running = pods.filter((p) => p.phase === "running").length;
  const phaseColor: Record<Phase, string> = { starting: "#eab308", running: "#22c55e", terminating: "#ef4444" };

  return (
    <Panel title="Kubernetes Deployment — Reconciliation" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="secondary" size="sm" onClick={scaleUp} disabled={busy}>
            ＋ scale up
          </Button>
          <Button variant="secondary" size="sm" onClick={scaleDown} disabled={busy}>
            − scale down
          </Button>
          <Button variant="primary" size="sm" onClick={rollingUpdate} disabled={busy}>
            🚀 rolling update → v2
          </Button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-between mb-3 text-xs font-mono">
            <span className="text-text-secondary">Deployment: orders-api</span>
            <span>
              <span className="text-text-secondary">desired </span>
              <span style={{ color: ACCENT }}>{desired}</span>
              <span className="text-text-secondary"> · running </span>
              <span style={{ color: running === desired ? "#22c55e" : "#eab308" }}>{running}</span>
            </span>
          </div>
          <div className="flex flex-wrap gap-2 min-h-[88px]">
            <AnimatePresence>
              {pods.map((pod) => (
                <motion.div
                  key={pod.id}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  className="rounded-lg border p-2.5 text-center w-[80px]"
                  style={{ borderColor: phaseColor[pod.phase], backgroundColor: `${phaseColor[pod.phase]}12` }}
                >
                  <div className="text-base">📦</div>
                  <div className="text-[10px] font-mono text-text-primary">pod-{pod.id}</div>
                  <div className="text-[9px] font-mono" style={{ color: phaseColor[pod.phase] }}>
                    {pod.phase}
                  </div>
                  <div className="text-[8px] font-mono text-text-secondary">{pod.version}</div>
                  <button
                    onClick={() => kill(pod.id)}
                    disabled={busy || pod.phase !== "running"}
                    className="mt-1 text-[8px] font-mono px-1 py-0.5 rounded border border-red-500/40 text-red-400 disabled:opacity-30 w-full"
                  >
                    kill
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[96px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Control Plane Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">Kill a Pod and watch the controller start a replacement to match the desired count…</span>
          ) : (
            log.map((line, i) => (
              <div
                key={i}
                className={
                  line.startsWith("✓")
                    ? "text-green-400"
                    : line.startsWith("💥") || line.startsWith("⚠")
                    ? "text-red-400"
                    : line.startsWith("🔁") || line.startsWith("🚀")
                    ? "text-blue-300"
                    : "text-text-secondary"
                }
              >
                {line}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          You declare desired state ("run 3 replicas of v2"); Kubernetes' control plane continuously reconciles reality toward it. Kill a Pod and the controller immediately starts a replacement — self-healing. A rolling update surges new-version Pods up and drains old ones gradually, so there's always capacity serving traffic: zero-downtime deploys.
        </p>
      </div>
    </Panel>
  );
}
