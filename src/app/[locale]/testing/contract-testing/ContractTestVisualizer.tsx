"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

// the consumer-driven contract: fields the consumer relies on
const CONTRACT = ["id", "name", "email"];

export default function ContractTestVisualizer() {
  const [broken, setBroken] = useState(false);
  const [results, setResults] = useState<Record<string, boolean | null>>({ id: null, name: null, email: null });
  const [verdict, setVerdict] = useState<"pass" | "fail" | null>(null);
  const [running, setRunning] = useState(false);

  // provider's actual response shape
  const providerFields = broken ? ["id", "name", "contact"] : ["id", "name", "email"];

  const verify = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setVerdict(null);
    setResults({ id: null, name: null, email: null });
    let allOk = true;
    for (const f of CONTRACT) {
      await sleep(450);
      const ok = providerFields.includes(f);
      if (!ok) allOk = false;
      setResults((r) => ({ ...r, [f]: ok }));
    }
    await sleep(300);
    setVerdict(allOk ? "pass" : "fail");
    setRunning(false);
  }, [providerFields, running]);

  return (
    <Panel title="Consumer-Driven Contract Verification (Pact)" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={verify} disabled={running}>
            ▶ Verify provider against contract
          </Button>
          <button
            onClick={() => setBroken((b) => !b)}
            disabled={running}
            className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
            style={{
              borderColor: broken ? "#ef4444" : "#374151",
              backgroundColor: broken ? "#ef444412" : "transparent",
              color: broken ? "#ef4444" : "#6b7280",
            }}
          >
            {broken ? "☑" : "☐"} provider renames email → contact
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Consumer / contract */}
          <div className="rounded-lg border bg-black/30 p-3" style={{ borderColor: `${ACCENT}40` }}>
            <div className="text-[10px] font-mono uppercase tracking-widest mb-2" style={{ color: ACCENT }}>
              Consumer (web-app) · the pact
            </div>
            <div className="text-[11px] font-mono text-text-secondary mb-2">GET /users/1 must return:</div>
            <pre className="text-[11px] font-mono text-[#d1d5db]">{`{
  "id":    number,
  "name":  string,
  "email": string   ← consumer reads this
}`}</pre>
          </div>

          {/* Provider response */}
          <div className="rounded-lg border border-border bg-black/30 p-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 mb-2">
              Provider (user-service) · actual response
            </div>
            <pre className="text-[11px] font-mono text-[#d1d5db]">{`{
  "id":      1,
  "name":    "Ada",
${broken ? '  "contact": "ada@x.com"  🐛' : '  "email":   "ada@x.com"'}
}`}</pre>
          </div>
        </div>

        {/* verification per field */}
        <div className="rounded-lg border border-border bg-black/40 p-3">
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">verification (provider side, in CI)</div>
          <div className="space-y-1.5">
            {CONTRACT.map((f) => {
              const r = results[f];
              return (
                <div key={f} className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-text-secondary">expects field &quot;{f}&quot;</span>
                  <span style={{ color: r === null ? "#6b7280" : r ? "#22c55e" : "#ef4444" }}>
                    {r === null ? "…" : r ? "✓ present" : "✗ MISSING"}
                  </span>
                </div>
              );
            })}
          </div>
          {verdict && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 rounded-md border px-3 py-2 text-xs font-mono"
              style={{
                borderColor: verdict === "pass" ? "#22c55e" : "#ef4444",
                backgroundColor: verdict === "pass" ? "#22c55e12" : "#ef444412",
                color: verdict === "pass" ? "#22c55e" : "#ef4444",
              }}
            >
              {verdict === "pass"
                ? "✓ Contract satisfied — provider can deploy safely"
                : "✗ Contract BROKEN — CI blocks the deploy before it breaks the consumer in prod"}
            </motion.div>
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Contract testing verifies that two services agree on their API without deploying both together or running slow end-to-end tests. The consumer defines a pact (the fields it relies on); the provider's CI verifies it still meets that pact. Rename a field the consumer needs and verification fails immediately — catching the breaking change before it reaches production.
        </p>
      </div>
    </Panel>
  );
}
