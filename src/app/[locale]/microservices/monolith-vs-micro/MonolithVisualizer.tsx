"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#f43f5e";

const MODULES = ["Users", "Orders", "Payments", "Search"];

type Mode = "monolith" | "micro";

export default function MonolithVisualizer() {
  const [mode, setMode] = useState<Mode>("monolith");
  const [deploying, setDeploying] = useState<string[]>([]);
  const [scaled, setScaled] = useState<Record<string, number>>({});
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const reset = useCallback(() => {
    setDeploying([]);
    setScaled({});
    setLog([]);
  }, []);

  const deploy = useCallback(
    async (mod: string) => {
      if (busy) return;
      setBusy(true);
      if (mode === "monolith") {
        setDeploying([...MODULES]);
        setLog((l) => [`⚠ Deploy "${mod}" → entire monolith redeploys — brief downtime for ALL modules`, ...l].slice(0, 6));
      } else {
        setDeploying([mod]);
        setLog((l) => [`✓ Deploy "${mod}" → only ${mod}-service redeploys, others keep serving`, ...l].slice(0, 6));
      }
      await sleep(900);
      setDeploying([]);
      setBusy(false);
    },
    [mode, busy]
  );

  const scale = useCallback(
    (mod: string) => {
      if (busy) return;
      if (mode === "monolith") {
        setScaled((s) => {
          const n = Math.min(3, (s.__all ?? 1) + 1);
          setLog((l) => [`⚠ Scaling needs more "${mod}" → must duplicate the WHOLE app (${n}× everything)`, ...l].slice(0, 6));
          return { __all: n };
        });
      } else {
        setScaled((s) => {
          const n = Math.min(3, (s[mod] ?? 1) + 1);
          setLog((l) => [`✓ Scale "${mod}" independently → ${n}× ${mod}-service only`, ...l].slice(0, 6));
          return { ...s, [mod]: n };
        });
      }
    },
    [mode, busy]
  );

  const copies = (mod: string) => (mode === "monolith" ? scaled.__all ?? 1 : scaled[mod] ?? 1);

  return (
    <Panel title="Monolith vs Microservices" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {(["monolith", "micro"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                reset();
              }}
              disabled={busy}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: mode === m ? ACCENT : "#374151",
                backgroundColor: mode === m ? `${ACCENT}20` : "transparent",
                color: mode === m ? ACCENT : "#9ca3af",
              }}
            >
              {m === "monolith" ? "🧱 Monolith" : "🧩 Microservices"}
            </button>
          ))}
          <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
            Reset
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          {mode === "monolith" ? (
            <div className="flex flex-col items-center gap-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">
                single deployable · {scaled.__all ?? 1}× instance(s)
              </div>
              <div className="flex gap-2">
                {Array.from({ length: scaled.__all ?? 1 }).map((_, ci) => (
                  <motion.div
                    key={ci}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-lg border-2 p-2"
                    style={{ borderColor: deploying.length === MODULES.length ? "#eab308" : ACCENT }}
                  >
                    <div className="grid grid-cols-2 gap-1.5">
                      {MODULES.map((mod) => (
                        <motion.div
                          key={mod}
                          animate={deploying.includes(mod) ? { opacity: [1, 0.3, 1] } : { opacity: 1 }}
                          transition={{ duration: 0.6, repeat: deploying.includes(mod) ? Infinity : 0 }}
                          className="rounded border border-border bg-surface/50 px-2 py-1.5 text-[10px] font-mono text-text-primary text-center"
                        >
                          {mod}
                        </motion.div>
                      ))}
                    </div>
                    <div className="mt-1.5 text-[9px] font-mono text-center text-text-secondary">🗄 one shared DB</div>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3 justify-center">
              {MODULES.map((mod) => (
                <div key={mod} className="flex flex-col items-center gap-1">
                  <div className="flex gap-1">
                    {Array.from({ length: copies(mod) }).map((_, ci) => (
                      <motion.div
                        key={ci}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={
                          deploying.includes(mod) ? { opacity: [1, 0.3, 1] } : { opacity: 1 }
                        }
                        transition={{ duration: 0.6, repeat: deploying.includes(mod) ? Infinity : 0 }}
                        className="rounded-lg border p-2 text-center w-[68px]"
                        style={{ borderColor: deploying.includes(mod) ? "#eab308" : `${ACCENT}70` }}
                      >
                        <div className="text-[10px] font-mono text-text-primary">{mod}</div>
                        <div className="text-[8px] font-mono text-text-secondary mt-1">🗄 own DB</div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MODULES.map((mod) => (
            <div key={mod} className="flex gap-1">
              <Button variant="secondary" size="sm" onClick={() => deploy(mod)} disabled={busy}>
                deploy {mod}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => scale(mod)} disabled={busy}>
                scale {mod}
              </Button>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[96px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Operations Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">Try deploying or scaling one module in each mode — compare the blast radius…</span>
          ) : (
            log.map((line, i) => (
              <div key={i} className={line.startsWith("✓") ? "text-green-400" : "text-yellow-400"}>
                {line}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          A monolith is one deployable with one database — simple to build and run, but you redeploy and scale the whole thing together. Microservices split it into independently deployable, independently scalable services with their own data — flexibility and isolation, paid for with network calls, distributed data, and operational complexity. Most teams should start monolith and extract services only when a real boundary demands it.
        </p>
      </div>
    </Panel>
  );
}
