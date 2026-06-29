"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#06b6d4";

const SERVICES = ["Users", "Orders", "Catalog", "Recommend"];

interface Route {
  label: string;
  targets: string[];
  aggregate: boolean;
}

const ROUTES: Record<string, Route> = {
  dashboard: { label: "GET /dashboard", targets: ["Users", "Orders", "Recommend"], aggregate: true },
  order: { label: "GET /orders/42", targets: ["Orders"], aggregate: false },
  product: { label: "GET /products/7", targets: ["Catalog", "Recommend"], aggregate: true },
};

export default function ApiGatewayVisualizer() {
  const [authOn, setAuthOn] = useState(true);
  const [rateLimitOn, setRateLimitOn] = useState(false);
  const [active, setActive] = useState<string[]>([]);
  const [gatewayStage, setGatewayStage] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const send = useCallback(
    async (key: string) => {
      if (busy) return;
      setBusy(true);
      setActive([]);
      const route = ROUTES[key];
      const newLog = [`→ client: ${route.label}`];
      setLog([...newLog]);
      await sleep(350);

      // gateway cross-cutting concerns
      if (authOn) {
        setGatewayStage("auth");
        newLog.push("  [gateway] ✓ JWT validated (auth offloaded from services)");
        setLog([...newLog]);
        await sleep(450);
      }
      if (rateLimitOn) {
        setGatewayStage("rate");
        // simulate occasional block
        newLog.push("  [gateway] ✓ within rate limit");
        setLog([...newLog]);
        await sleep(400);
      }

      // routing / aggregation
      setGatewayStage("route");
      newLog.push(
        route.aggregate
          ? `  [gateway] aggregating ${route.targets.length} services into one response`
          : `  [gateway] routing to ${route.targets[0]}-service`
      );
      setLog([...newLog]);
      await sleep(400);

      // fan out (parallel)
      setActive(route.targets);
      for (const t of route.targets) {
        newLog.push(`    ⇄ ${t}-service → 200 OK`);
      }
      setLog([...newLog]);
      await sleep(750);

      setGatewayStage("respond");
      newLog.push(
        route.aggregate ? "✓ single merged JSON response → client" : "✓ response → client"
      );
      setLog([...newLog]);
      await sleep(300);
      setActive([]);
      setGatewayStage(null);
      setBusy(false);
    },
    [authOn, rateLimitOn, busy]
  );

  return (
    <Panel title="API Gateway — Routing & Aggregation" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          {Object.entries(ROUTES).map(([k, r]) => (
            <Button key={k} variant="secondary" size="sm" onClick={() => send(k)} disabled={busy}>
              {r.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <Toggle label="Auth offload" on={authOn} set={setAuthOn} disabled={busy} />
          <Toggle label="Rate limiting" on={rateLimitOn} set={setRateLimitOn} disabled={busy} />
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Node label="Client" color="#3b82f6" active={false} />
            <span className="text-text-secondary">→</span>
            <motion.div
              animate={gatewayStage ? { scale: [1, 1.04, 1] } : { scale: 1 }}
              className="rounded-lg border px-4 py-2 text-center"
              style={{ borderColor: ACCENT, backgroundColor: `${ACCENT}15` }}
            >
              <div className="text-xs font-mono font-bold" style={{ color: ACCENT }}>
                ⬡ API Gateway
              </div>
              <div className="text-[9px] font-mono text-text-secondary mt-0.5 h-3">
                {gatewayStage === "auth"
                  ? "authenticating…"
                  : gatewayStage === "rate"
                  ? "rate check…"
                  : gatewayStage === "route"
                  ? "routing…"
                  : gatewayStage === "respond"
                  ? "aggregating…"
                  : "single entry point"}
              </div>
            </motion.div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {SERVICES.map((s) => {
              const isActive = active.includes(s);
              return (
                <motion.div
                  key={s}
                  animate={isActive ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                  className="rounded-lg border p-2 text-center"
                  style={{
                    borderColor: isActive ? ACCENT : "#374151",
                    backgroundColor: isActive ? `${ACCENT}18` : "#1a1a1a",
                  }}
                >
                  <div className="text-[11px] font-mono" style={{ color: isActive ? ACCENT : "#9ca3af" }}>
                    {s}
                  </div>
                  <div className="text-[8px] font-mono text-text-secondary">service</div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[120px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Gateway Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">Send a request — /dashboard fans out to several services and merges the result…</span>
          ) : (
            log.map((line, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className={
                  line.startsWith("✓")
                    ? "text-green-400"
                    : line.includes("⇄")
                    ? "text-cyan-300"
                    : line.startsWith("→")
                    ? "text-blue-300 font-bold"
                    : "text-text-secondary"
                }
              >
                {line}
              </motion.div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          The gateway is the single front door to many services. It routes each request to the right service, can aggregate several into one response (so the client makes one call, not five), and offloads cross-cutting concerns — auth, rate limiting, TLS, caching — so individual services don't each reimplement them.
        </p>
      </div>
    </Panel>
  );
}

function Node({ label, color, active }: { label: string; color: string; active: boolean }) {
  return (
    <div
      className="rounded-lg border px-3 py-2 text-center"
      style={{ borderColor: active ? color : "#374151", backgroundColor: active ? `${color}18` : "#1a1a1a" }}
    >
      <span className="text-xs font-mono font-bold" style={{ color }}>
        {label}
      </span>
    </div>
  );
}

function Toggle({ label, on, set, disabled }: { label: string; on: boolean; set: (v: boolean) => void; disabled: boolean }) {
  return (
    <button
      onClick={() => set(!on)}
      disabled={disabled}
      className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
      style={{
        borderColor: on ? ACCENT : "#374151",
        backgroundColor: on ? `${ACCENT}15` : "transparent",
        color: on ? ACCENT : "#6b7280",
      }}
    >
      {on ? "☑" : "☐"} {label}
    </button>
  );
}
