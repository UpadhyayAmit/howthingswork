"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

interface Behavior {
  id: string;
  name: string;
  enabled: boolean;
}

export default function MediatorVisualizer() {
  const [behaviors, setBehaviors] = useState<Behavior[]>([
    { id: "log", name: "LoggingBehavior", enabled: true },
    { id: "valid", name: "ValidationBehavior", enabled: true },
    { id: "perf", name: "PerformanceBehavior", enabled: false },
  ]);
  const [validInput, setValidInput] = useState(true);
  const [activeStage, setActiveStage] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);

  const toggle = (id: string) =>
    setBehaviors((prev) => prev.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b)));

  const send = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setLog([]);
    const active = behaviors.filter((b) => b.enabled);
    const newLog: string[] = ["→ mediator.Send(new CreateOrderCommand{...})"];
    setLog([...newLog]);
    await sleep(400);

    // request flows down through behaviors
    let shortCircuited = false;
    for (const b of active) {
      setActiveStage(b.id);
      newLog.push(`  [→] ${b.name}: pre-processing`);
      setLog([...newLog]);
      await sleep(500);
      if (b.id === "valid" && !validInput) {
        newLog.push(`  ⚡ ValidationBehavior: FluentValidation failed → short-circuit (no handler)`);
        setLog([...newLog]);
        shortCircuited = true;
        break;
      }
    }

    if (!shortCircuited) {
      setActiveStage("handler");
      newLog.push("  ● CreateOrderHandler.Handle() — the actual business logic");
      setLog([...newLog]);
      await sleep(650);
      // unwind back up
      for (let i = active.length - 1; i >= 0; i--) {
        setActiveStage(active[i].id);
        newLog.push(`  [←] ${active[i].name}: post-processing`);
        setLog([...newLog]);
        await sleep(380);
      }
      newLog.push("✓ Response returned to caller");
      setLog([...newLog]);
    } else {
      newLog.push("✗ ValidationException returned — handler never ran");
      setLog([...newLog]);
    }
    setActiveStage(null);
    setRunning(false);
  }, [behaviors, validInput, running]);

  const active = behaviors.filter((b) => b.enabled);

  return (
    <Panel title="Mediator Pipeline (MediatR-style)" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={send} disabled={running}>
            ▶ mediator.Send()
          </Button>
          <button
            onClick={() => setValidInput((v) => !v)}
            disabled={running}
            className="text-xs font-mono px-2.5 py-1 rounded-md border"
            style={{
              borderColor: validInput ? "#22c55e60" : "#ef444460",
              color: validInput ? "#22c55e" : "#ef4444",
              backgroundColor: validInput ? "#22c55e12" : "#ef444412",
            }}
          >
            request: {validInput ? "valid" : "invalid"}
          </button>
          <span className="text-[11px] font-mono text-text-secondary">toggle behaviors below ↓</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {behaviors.map((b) => (
            <button
              key={b.id}
              onClick={() => toggle(b.id)}
              disabled={running}
              className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
              style={{
                borderColor: b.enabled ? ACCENT : "#374151",
                backgroundColor: b.enabled ? `${ACCENT}18` : "transparent",
                color: b.enabled ? ACCENT : "#6b7280",
              }}
            >
              {b.enabled ? "☑" : "☐"} {b.name}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* pipeline */}
          <div className="space-y-1.5">
            <Stage label="Sender (Controller)" color="#3b82f6" active={activeStage === "sender"} />
            <Connector />
            <Stage label="IMediator" color={ACCENT} active={false} />
            {active.map((b) => (
              <div key={b.id}>
                <Connector />
                <Stage label={b.name} color="#eab308" active={activeStage === b.id} dashed />
              </div>
            ))}
            <Connector />
            <Stage label="Request Handler" color="#22c55e" active={activeStage === "handler"} />
          </div>

          {/* log */}
          <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[200px]">
            <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Dispatch Log</div>
            {log.length === 0 ? (
              <span className="text-text-secondary/50 italic">Send a request — watch it pass through behaviors, hit the handler, then unwind…</span>
            ) : (
              log.map((line, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={
                    line.startsWith("✓")
                      ? "text-green-400"
                      : line.startsWith("✗") || line.includes("⚡")
                      ? "text-red-400"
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
          A mediator decouples senders from handlers: the controller just sends a request and the mediator routes it to the one handler that can process it. Cross-cutting concerns (logging, validation, performance) become pipeline behaviors that wrap every handler — no duplication. Make the request invalid to watch ValidationBehavior short-circuit before the handler ever runs.
        </p>
      </div>
    </Panel>
  );
}

function Stage({ label, color, active, dashed }: { label: string; color: string; active: boolean; dashed?: boolean }) {
  return (
    <motion.div
      animate={active ? { scale: [1, 1.03, 1] } : { scale: 1 }}
      className={`rounded-lg border ${dashed ? "border-dashed" : ""} px-3 py-2 text-center`}
      style={{
        borderColor: active ? color : "#374151",
        backgroundColor: active ? `${color}18` : "#1a1a1a",
        boxShadow: active ? `0 0 12px ${color}50` : "none",
      }}
    >
      <span className="text-xs font-mono font-semibold" style={{ color: active ? color : "#9ca3af" }}>
        {label}
      </span>
    </motion.div>
  );
}

function Connector() {
  return <div className="text-center text-text-secondary/40 text-xs leading-none">↓</div>;
}
