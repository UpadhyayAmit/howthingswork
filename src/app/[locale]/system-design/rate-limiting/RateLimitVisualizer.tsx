"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#ef4444";
const CAPACITY = 10;
const REFILL_MS = 600; // one token every 600ms

export default function RateLimitVisualizer() {
  const [tokens, setTokens] = useState(CAPACITY);
  const [allowed, setAllowed] = useState(0);
  const [blocked, setBlocked] = useState(0);
  const [flash, setFlash] = useState<"ok" | "deny" | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;

  // refill loop — token bucket fills steadily up to capacity
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setTokens((t) => Math.min(CAPACITY, t + 1));
    }, REFILL_MS);
    return () => clearInterval(id);
  }, [paused]);

  const request = useCallback(() => {
    if (tokensRef.current > 0) {
      setTokens((t) => t - 1);
      setAllowed((a) => a + 1);
      setFlash("ok");
      setLog((l) => ["✓ 200 OK — consumed 1 token", ...l].slice(0, 6));
    } else {
      setBlocked((b) => b + 1);
      setFlash("deny");
      setLog((l) => ["✗ 429 Too Many Requests — bucket empty", ...l].slice(0, 6));
    }
    setTimeout(() => setFlash(null), 220);
  }, []);

  const burst = useCallback(async () => {
    for (let i = 0; i < 8; i++) {
      request();
      await sleep(90);
    }
  }, [request]);

  const reset = useCallback(() => {
    setTokens(CAPACITY);
    setAllowed(0);
    setBlocked(0);
    setLog([]);
    setFlash(null);
  }, []);

  return (
    <Panel title="Token Bucket Rate Limiter" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={request}>
            ▶ Send Request
          </Button>
          <Button variant="secondary" size="sm" onClick={burst}>
            Burst ×8
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setPaused((p) => !p)}>
            {paused ? "▶ Resume refill" : "⏸ Pause refill"}
          </Button>
          <Button variant="ghost" size="sm" onClick={reset}>
            Reset
          </Button>
          <span className="text-[11px] font-mono text-text-secondary ml-1">
            refill: +1 token / {REFILL_MS}ms · capacity {CAPACITY}
          </span>
        </div>

        {/* Bucket */}
        <div
          className="rounded-lg border bg-black/30 p-5 transition-colors"
          style={{ borderColor: flash === "deny" ? ACCENT : flash === "ok" ? "#22c55e" : "#27272a" }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-text-secondary">Available tokens</span>
            <span className="text-sm font-mono font-bold" style={{ color: tokens === 0 ? ACCENT : "#22c55e" }}>
              {tokens} / {CAPACITY}
            </span>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {Array.from({ length: CAPACITY }).map((_, i) => {
              const filled = i < tokens;
              return (
                <motion.div
                  key={i}
                  className="w-7 h-7 rounded-full border"
                  animate={{
                    backgroundColor: filled ? ACCENT : "transparent",
                    borderColor: filled ? ACCENT : "#374151",
                    scale: filled ? 1 : 0.85,
                  }}
                  transition={{ duration: 0.25 }}
                />
              );
            })}
          </div>
          <div className="mt-3 h-5">
            <AnimatePresence mode="wait">
              {flash && (
                <motion.span
                  key={flash + Date.now()}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-xs font-mono font-bold"
                  style={{ color: flash === "ok" ? "#22c55e" : ACCENT }}
                >
                  {flash === "ok" ? "request allowed →" : "request rejected (429) →"}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-center">
          <Stat label="Allowed (200)" value={String(allowed)} color="#22c55e" />
          <Stat label="Blocked (429)" value={String(blocked)} color={blocked > 0 ? ACCENT : "#6b7280"} />
        </div>

        {/* Log */}
        <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-xs min-h-[96px]">
          <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">Request Log</div>
          {log.length === 0 ? (
            <span className="text-text-secondary/50 italic">Hit "Burst ×8" — the first 10 requests pass, then you're throttled until tokens refill…</span>
          ) : (
            log.map((line, i) => (
              <div key={i} className={line.startsWith("✓") ? "text-green-400" : "text-red-400"}>
                {line}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          The bucket allows short bursts (up to {CAPACITY} at once) but enforces a steady long-run rate (the refill speed). Drain it with a burst, then watch tokens trickle back. Pause the refill to simulate a sustained overload — every request gets a 429.
        </p>
      </div>
    </Panel>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface/40 py-2">
      <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary">{label}</div>
      <div className="text-sm font-mono font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}
