"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#3b82f6";

type Mode = "session" | "jwt";

interface Step {
  text: string;
  kind: "info" | "good" | "warn" | "store";
}

export default function AuthScaleVisualizer() {
  const [mode, setMode] = useState<Mode>("session");
  const [steps, setSteps] = useState<Step[]>([]);
  const [hitStore, setHitStore] = useState(false);
  const [activeServer, setActiveServer] = useState<number | null>(null);
  const [running, setRunning] = useState(false);

  const reset = useCallback(() => {
    setSteps([]);
    setHitStore(false);
    setActiveServer(null);
  }, []);

  const push = (s: Step) => setSteps((prev) => [...prev, s]);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    reset();
    await sleep(150);

    // login
    setActiveServer(0);
    push({ text: "① Login: POST /login with username + password to app-server-1", kind: "info" });
    await sleep(700);

    if (mode === "session") {
      setHitStore(true);
      push({ text: "② Server creates a session row in the shared store (Redis)", kind: "store" });
      await sleep(700);
      setHitStore(false);
      push({ text: "③ Returns opaque session-id in a cookie (no data inside it)", kind: "info" });
      await sleep(700);
      // later request lands on a DIFFERENT server
      setActiveServer(2);
      push({ text: "④ Next request (with cookie) is load-balanced to app-server-3", kind: "info" });
      await sleep(700);
      setHitStore(true);
      push({ text: "⑤ Server-3 must look up the session-id in the shared store — extra hop", kind: "warn" });
      await sleep(800);
      setHitStore(false);
      push({ text: "✓ Session valid → request served. Logout = delete row → instant revocation", kind: "good" });
    } else {
      push({ text: "② Server signs a JWT containing the claims (sub, role, exp)", kind: "info" });
      await sleep(700);
      push({ text: "③ Returns the self-contained token — all identity is INSIDE it", kind: "info" });
      await sleep(700);
      setActiveServer(2);
      push({ text: "④ Next request (Bearer token) is load-balanced to app-server-3", kind: "info" });
      await sleep(700);
      push({ text: "⑤ Server-3 verifies the signature LOCALLY — no store lookup, no hop", kind: "good" });
      await sleep(800);
      push({ text: "⚠ Trade-off: can't easily revoke — token stays valid until it expires", kind: "warn" });
    }
    setActiveServer(null);
    setRunning(false);
  }, [mode, running, reset]);

  return (
    <Panel title="Authentication at Scale: Session vs JWT" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {(["session", "jwt"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                reset();
              }}
              disabled={running}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: mode === m ? ACCENT : "#374151",
                backgroundColor: mode === m ? `${ACCENT}20` : "transparent",
                color: mode === m ? ACCENT : "#9ca3af",
              }}
            >
              {m === "session" ? "Server Sessions (stateful)" : "JWT (stateless)"}
            </button>
          ))}
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Run flow
          </Button>
        </div>

        {/* Topology */}
        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[0, 1, 2].map((i) => {
              const isActive = activeServer === i;
              return (
                <motion.div
                  key={i}
                  animate={isActive ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                  className="rounded-lg border p-2 text-center"
                  style={{ borderColor: isActive ? ACCENT : "#374151", backgroundColor: isActive ? `${ACCENT}18` : "#1a1a1a" }}
                >
                  <div className="text-xs font-mono font-semibold" style={{ color: isActive ? ACCENT : "#e5e7eb" }}>
                    app-server-{i + 1}
                  </div>
                  <div className="text-[9px] font-mono text-text-secondary">stateless</div>
                </motion.div>
              );
            })}
          </div>

          <div className="flex items-center justify-center my-1">
            <motion.div
              animate={hitStore ? { opacity: [0.2, 1, 0.2] } : { opacity: 0.2 }}
              transition={{ duration: 0.8, repeat: hitStore ? Infinity : 0 }}
              className="text-text-secondary text-sm"
            >
              ↕
            </motion.div>
          </div>

          <div
            className="rounded-lg border p-2 text-center transition-all"
            style={{
              borderColor: mode === "jwt" ? "#37415140" : hitStore ? "#22c55e" : "#374151",
              backgroundColor: mode === "jwt" ? "#0f0f0f" : hitStore ? "#22c55e12" : "#1a1a1a",
              opacity: mode === "jwt" ? 0.4 : 1,
            }}
          >
            <div className="text-xs font-mono font-semibold" style={{ color: mode === "jwt" ? "#6b7280" : "#22c55e" }}>
              🗄 Shared Session Store (Redis)
            </div>
            <div className="text-[9px] font-mono text-text-secondary">
              {mode === "jwt" ? "not needed — JWT is self-contained" : "every server depends on this for validation"}
            </div>
          </div>
        </div>

        {/* Steps log */}
        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[150px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Auth Flow</div>
          {steps.length === 0 ? (
            <span className="text-text-secondary/50 italic">Press "Run flow" to trace a login + a follow-up request…</span>
          ) : (
            <div className="space-y-1">
              <AnimatePresence>
                {steps.map((s, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={
                      s.kind === "good"
                        ? "text-green-400"
                        : s.kind === "warn"
                        ? "text-yellow-400"
                        : s.kind === "store"
                        ? "text-cyan-300"
                        : "text-text-secondary"
                    }
                  >
                    {s.text}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Sessions keep auth state on the server — simple and instantly revocable, but every app server must reach a shared store to validate (a dependency + a hop). JWTs put signed claims in the token so any server validates locally with zero shared state — perfect for scaling out, at the cost of hard revocation. Most large systems use short-lived JWTs + refresh tokens to get the best of both.
        </p>
      </div>
    </Panel>
  );
}
