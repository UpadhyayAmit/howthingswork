"use client";

import { useCallback, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

interface Deco {
  id: string;
  name: string;
  enabled: boolean;
  pre: string;
  post: string;
}

export default function DecoratorVisualizer() {
  const [decos, setDecos] = useState<Deco[]>([
    { id: "log", name: "LoggingDecorator", enabled: true, pre: "log: request in", post: "log: response out" },
    { id: "cache", name: "CachingDecorator", enabled: true, pre: "check cache", post: "store in cache" },
    { id: "retry", name: "RetryDecorator", enabled: false, pre: "attempt 1/3", post: "succeeded" },
  ]);
  const [cached, setCached] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);

  const toggle = (id: string) =>
    setDecos((prev) => prev.map((d) => (d.id === id ? { ...d, enabled: !d.enabled } : d)));

  const call = useCallback(async () => {
    if (running) return;
    setRunning(true);
    const active = decos.filter((d) => d.enabled);
    const newLog = ["→ service.fetch(userId: 42)"];
    setLog([...newLog]);
    await sleep(350);

    let shortCircuit = false;
    // inward through decorators
    for (const d of active) {
      setActiveId(d.id);
      newLog.push(`  [→] ${d.name}: ${d.pre}`);
      setLog([...newLog]);
      await sleep(450);
      if (d.id === "cache" && cached) {
        newLog.push("  ⚡ CachingDecorator: HIT — returning cached value, core skipped");
        setLog([...newLog]);
        shortCircuit = true;
        break;
      }
    }

    if (!shortCircuit) {
      setActiveId("core");
      newLog.push("  ● CoreDataService: real fetch from database");
      setLog([...newLog]);
      await sleep(600);
      setCached(true);
      // unwind outward
      for (let i = active.length - 1; i >= 0; i--) {
        setActiveId(active[i].id);
        newLog.push(`  [←] ${active[i].name}: ${active[i].post}`);
        setLog([...newLog]);
        await sleep(380);
      }
    }
    newLog.push("✓ result returned to caller");
    setLog([...newLog]);
    setActiveId(null);
    setRunning(false);
  }, [decos, cached, running]);

  const reset = () => {
    setCached(false);
    setLog([]);
    setActiveId(null);
  };

  const active = decos.filter((d) => d.enabled);

  return (
    <Panel title="Decorator / Chain of Responsibility" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={call} disabled={running}>
            ▶ fetch()
          </Button>
          <Button variant="ghost" size="sm" onClick={reset} disabled={running}>
            Reset (clear cache)
          </Button>
          <span
            className="text-[11px] font-mono px-2 py-1 rounded border"
            style={{ borderColor: cached ? "#22c55e50" : "#37415160", color: cached ? "#22c55e" : "#6b7280" }}
          >
            cache: {cached ? "warm" : "cold"}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {decos.map((d) => (
            <button
              key={d.id}
              onClick={() => toggle(d.id)}
              disabled={running}
              className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
              style={{
                borderColor: d.enabled ? ACCENT : "#374151",
                backgroundColor: d.enabled ? `${ACCENT}18` : "transparent",
                color: d.enabled ? ACCENT : "#6b7280",
              }}
            >
              {d.enabled ? "☑" : "☐"} {d.name}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* nested decorators */}
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">
              wrapped object (onion of decorators)
            </div>
            <NestedDecos decos={active} activeId={activeId} />
          </div>

          {/* log */}
          <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[200px]">
            <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Call Log</div>
            {log.length === 0 ? (
              <span className="text-text-secondary/50 italic">
                Call fetch() once (cold cache → reaches core). Call again (warm cache → CachingDecorator short-circuits).
              </span>
            ) : (
              log.map((line, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={
                    line.startsWith("✓")
                      ? "text-green-400"
                      : line.includes("⚡")
                      ? "text-yellow-400"
                      : line.includes("●")
                      ? "text-green-300 font-bold"
                      : line.startsWith("→")
                      ? "text-purple-300 font-bold"
                      : line.includes("[←]")
                      ? "text-cyan-300"
                      : "text-text-secondary"
                  }
                >
                  {line}
                </motion.div>
              ))
            )}
          </div>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          A decorator wraps an object in another object with the same interface, adding behavior before/after delegating inward — stack them like an onion to compose cross-cutting concerns (logging, caching, retry) without touching the core or each other. A link in the chain can also short-circuit: a warm CachingDecorator answers immediately and the core never runs.
        </p>
      </div>
    </Panel>
  );
}

function NestedDecos({ decos, activeId }: { decos: Deco[]; activeId: string | null }) {
  const core = (
    <motion.div
      animate={activeId === "core" ? { scale: [1, 1.05, 1] } : { scale: 1 }}
      className="rounded-lg border px-3 py-2 text-center"
      style={{
        borderColor: activeId === "core" ? "#22c55e" : "#374151",
        backgroundColor: activeId === "core" ? "#22c55e18" : "#1a1a1a",
      }}
    >
      <span className="text-xs font-mono font-semibold text-green-400">CoreDataService</span>
    </motion.div>
  );

  return decos.reduceRight<ReactNode>((inner, d) => {
    const isActive = activeId === d.id;
    return (
      <motion.div
        key={d.id}
        animate={isActive ? { scale: [1, 1.02, 1] } : { scale: 1 }}
        className="rounded-lg border p-3"
        style={{
          borderColor: isActive ? ACCENT : "#374151",
          backgroundColor: isActive ? `${ACCENT}10` : "transparent",
        }}
      >
        <div className="text-[11px] font-mono mb-2" style={{ color: isActive ? ACCENT : "#9ca3af" }}>
          {d.name}
        </div>
        {inner}
      </motion.div>
    );
  }, core);
}
