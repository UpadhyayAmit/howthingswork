"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

type StageState = "pending" | "running" | "passed" | "blocked" | "failed";

type Stage = {
  id: string;
  label: string;
  detail: string;
};

const STAGES: Stage[] = [
  { id: "commit", label: "Commit", detail: "Push to main or open PR" },
  { id: "build", label: "Build", detail: "Restore, compile, unit test" },
  { id: "scan", label: "Quality", detail: "Lint, SAST, dependency scan" },
  { id: "artifact", label: "Artifact", detail: "Versioned immutable package" },
  { id: "deploy", label: "Deploy", detail: "Slot deploy, config, migration" },
  { id: "gate", label: "Gate", detail: "Approval and health checks" },
  { id: "swap", label: "Release", detail: "Swap slot or promote ring" },
];

const stateStyles: Record<StageState, string> = {
  pending: "border-white/10 bg-white/[0.03] text-white/45",
  running: "border-purple-500/60 bg-purple-500/15 text-purple-200",
  passed: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300",
  blocked: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  failed: "border-red-500/50 bg-red-500/10 text-red-300",
};

const initialStates = Object.fromEntries(STAGES.map((stage) => [stage.id, "pending"])) as Record<string, StageState>;

export default function DevOpsPipelinesVisualizer() {
  const [states, setStates] = useState<Record<string, StageState>>(initialStates);
  const [mode, setMode] = useState<"healthy" | "gate" | "failed">("healthy");
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const reset = () => {
    setStates(initialStates);
    setLogs([]);
    setIsRunning(false);
  };

  const updateStage = (id: string, state: StageState) => {
    setStates((current) => ({ ...current, [id]: state }));
  };

  const addLog = (line: string) => {
    setLogs((current) => [...current, line]);
  };

  const run = useCallback(async () => {
    if (isRunning) return;
    reset();
    setIsRunning(true);

    for (const stage of STAGES) {
      updateStage(stage.id, "running");
      addLog(`${stage.label}: started`);
      await sleep(550);

      if (mode === "failed" && stage.id === "scan") {
        updateStage(stage.id, "failed");
        addLog("Quality: dependency scan found a critical CVE. Pipeline stopped.");
        setIsRunning(false);
        return;
      }

      if (mode === "gate" && stage.id === "gate") {
        updateStage(stage.id, "blocked");
        addLog("Gate: waiting for production approval and change window.");
        setIsRunning(false);
        return;
      }

      updateStage(stage.id, "passed");
      addLog(`${stage.label}: passed`);
      await sleep(250);
    }

    addLog("Release: production traffic promoted successfully.");
    setIsRunning(false);
  }, [isRunning, mode]);

  return (
    <Panel>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              ["healthy", "Healthy run"],
              ["gate", "Approval gate"],
              ["failed", "Scan failure"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setMode(value as "healthy" | "gate" | "failed")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  mode === value
                    ? "bg-purple-500/20 border-purple-500/50 text-purple-200"
                    : "border-white/10 text-white/45 hover:text-white/75"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex gap-2 ml-auto">
            <Button onClick={run} disabled={isRunning} variant="primary">
              {isRunning ? "Running..." : "Run pipeline"}
            </Button>
            <Button onClick={reset} variant="secondary">
              Reset
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {STAGES.map((stage, index) => (
            <motion.div
              key={stage.id}
              animate={{
                scale: states[stage.id] === "running" ? [1, 1.04, 1] : 1,
              }}
              transition={{ duration: 0.75, repeat: states[stage.id] === "running" ? Infinity : 0 }}
              className={`relative rounded-xl border p-3 min-h-[112px] ${stateStyles[states[stage.id]]}`}
            >
              <div className="text-[11px] font-mono text-white/35 mb-2">0{index + 1}</div>
              <div className="font-semibold text-sm mb-1">{stage.label}</div>
              <div className="text-xs leading-relaxed text-white/55">{stage.detail}</div>
              <div className="mt-3 text-[10px] uppercase tracking-wider font-bold">{states[stage.id]}</div>
            </motion.div>
          ))}
        </div>

        <div className="rounded-xl border border-border bg-background/40 p-4 min-h-[150px]">
          <div className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">
            Pipeline log
          </div>
          <div className="space-y-1 font-mono text-xs text-text-secondary">
            {logs.length === 0 ? (
              <div className="text-white/35">Run a scenario to watch stage transitions.</div>
            ) : (
              logs.map((line, index) => <div key={`${line}-${index}`}>{line}</div>)
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}
