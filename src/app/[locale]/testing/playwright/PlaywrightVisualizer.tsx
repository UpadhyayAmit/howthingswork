"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#84cc16";

type Screen = "login" | "loading" | "dashboard";

export default function PlaywrightVisualizer() {
  const [autoWait, setAutoWait] = useState(true);
  const [screen, setScreen] = useState<Screen>("login");
  const [log, setLog] = useState<string[]>([]);
  const [retries, setRetries] = useState(0);
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setScreen("login");
    setRetries(0);
    const out: string[] = [];
    const push = (s: string) => {
      out.push(s);
      setLog([...out]);
    };

    push("→ await page.goto('/login')");
    await sleep(500);
    push("→ await page.getByLabel('Email').fill('a@b.com')");
    await sleep(450);
    push("→ await page.getByRole('button', { name: 'Sign in' }).click()");
    setScreen("loading");
    await sleep(450);
    push("   ...app fetches the dashboard asynchronously (slow network)");

    if (autoWait) {
      push("→ await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()");
      // auto-wait retries until it appears
      for (let i = 1; i <= 3; i++) {
        setRetries(i);
        push(`   ⏳ auto-wait poll ${i}: not visible yet — retrying…`);
        await sleep(550);
      }
      setScreen("dashboard");
      push("   ✓ element appeared — assertion passes (no flakiness)");
    } else {
      push("→ await page.waitForTimeout(800)  // ❌ hard-coded sleep");
      await sleep(800);
      // dashboard not ready yet in this run → flaky failure
      push("→ expect(heading 'Dashboard').toBeVisible()");
      push("   ✗ FAIL — element not ready after fixed 800ms wait (flaky!)");
      // it would have appeared shortly after
      await sleep(400);
      setScreen("dashboard");
    }
    setRunning(false);
  }, [autoWait, running]);

  return (
    <Panel title="Playwright E2E — Auto-Waiting vs Flaky Sleeps" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="primary" size="sm" onClick={run} disabled={running}>
            ▶ Run E2E test
          </Button>
          <button
            onClick={() => setAutoWait((v) => !v)}
            disabled={running}
            className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
            style={{
              borderColor: autoWait ? ACCENT : "#ef444460",
              backgroundColor: autoWait ? `${ACCENT}15` : "#ef444412",
              color: autoWait ? ACCENT : "#ef4444",
            }}
          >
            {autoWait ? "auto-wait (robust)" : "hard-coded sleep (flaky)"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* mock browser */}
          <div className="rounded-lg border border-border bg-black/30 overflow-hidden">
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-border bg-surface/40">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
              <span className="ml-2 text-[10px] font-mono text-text-secondary">chromium · /{screen === "login" ? "login" : "dashboard"}</span>
            </div>
            <div className="p-5 min-h-[150px] flex items-center justify-center">
              <AnimatePresence mode="wait">
                {screen === "login" && (
                  <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full max-w-[200px] space-y-2">
                    <div className="h-7 rounded bg-surface/60 border border-border" />
                    <div className="h-7 rounded bg-surface/60 border border-border" />
                    <div className="h-7 rounded text-center text-[11px] font-mono flex items-center justify-center" style={{ backgroundColor: `${ACCENT}25`, color: ACCENT }}>
                      Sign in
                    </div>
                  </motion.div>
                )}
                {screen === "loading" && (
                  <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }} className="w-8 h-8 rounded-full border-2 border-border" style={{ borderTopColor: ACCENT }} />
                  </motion.div>
                )}
                {screen === "dashboard" && (
                  <motion.div key="dash" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
                    <div className="text-sm font-mono font-bold" style={{ color: ACCENT }}>Dashboard</div>
                    <div className="text-[10px] font-mono text-text-secondary mt-1">heading rendered</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* log */}
          <div className="rounded-lg border border-border bg-black/40 p-3 font-mono text-[11px] min-h-[150px]">
            <div className="text-text-secondary mb-2 uppercase tracking-widest text-[10px]">
              Test Run {retries > 0 && <span style={{ color: ACCENT }}>· retry {retries}</span>}
            </div>
            {log.length === 0 ? (
              <span className="text-text-secondary/50 italic">Run with auto-wait, then switch to the hard-coded sleep and run again — watch it go flaky…</span>
            ) : (
              log.map((line, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={
                    line.includes("✓")
                      ? "text-green-400"
                      : line.includes("✗")
                      ? "text-red-400"
                      : line.includes("⏳")
                      ? "text-yellow-400"
                      : line.startsWith("→")
                      ? "text-lime-300"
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
          E2E tests drive a real browser like a user would. Playwright's web-first assertions auto-wait: they poll until the element is actionable/visible (up to a timeout) instead of guessing with fixed sleeps. That's the cure for flakiness — a hard-coded waitForTimeout either wastes time or fails when the app is a little slow. Query by accessible role/label so tests survive markup changes.
        </p>
      </div>
    </Panel>
  );
}
