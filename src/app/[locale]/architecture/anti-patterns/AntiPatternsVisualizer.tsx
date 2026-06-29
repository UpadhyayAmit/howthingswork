"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#ef4444";

interface AntiPattern {
  name: string;
  icon: string;
  smell: string;
  smellCode: string;
  fix: string;
  fixRef: string;
}

const PATTERNS: AntiPattern[] = [
  {
    name: "God Object",
    icon: "👑",
    smell: "One class knows and does everything — thousands of lines, dozens of dependencies. Every feature touches it, so every change risks everything.",
    smellCode: `class OrderManager {
  validate() {} calculateTax() {} chargeCard() {}
  updateInventory() {} sendEmail() {} generatePdf() {}
  log() {} exportCsv() {} /* ...40 more methods */
}`,
    fix: "Split by responsibility into focused collaborators (Single Responsibility). Each class has one reason to change and can be tested alone.",
    fixRef: "→ OrderValidator, TaxCalculator, PaymentService, Inventory, Mailer …",
  },
  {
    name: "Service Locator",
    icon: "🧭",
    smell: "Classes pull dependencies from a global registry instead of receiving them. Dependencies become hidden — you can't tell what a class needs from its signature.",
    smellCode: `class OrderService {
  process() {
    var repo = Locator.get("OrderRepo");   // hidden dependency
    var mail = Locator.get("Mailer");      // hidden dependency
  }                                        // untestable, surprising
}`,
    fix: "Use Dependency Injection: declare dependencies in the constructor so they're explicit, required, and easy to substitute in tests.",
    fixRef: "→ constructor(private repo: OrderRepo, private mailer: Mailer) {}",
  },
  {
    name: "Magic Values",
    icon: "🔮",
    smell: "Unexplained literals scattered through the code. What does 3 mean? Why 86400? Change one and you must hunt down every duplicate.",
    smellCode: `if (user.status === 3) { /* what is 3? */ }
setTimeout(refresh, 86400000);   // ...a day? in ms?
if (order.total > 500) applyDiscount();`,
    fix: "Name them as constants/enums. The name documents intent and there's one place to change the value.",
    fixRef: "→ UserStatus.Suspended, ONE_DAY_MS, FREE_SHIPPING_THRESHOLD",
  },
  {
    name: "Premature Optimization",
    icon: "⏱️",
    smell: "Complex caching, micro-tuning, and hand-rolled data structures added before any profiling — for code that isn't even a bottleneck. Complexity with no measured benefit.",
    smellCode: `// hand-rolled bit-packing + cache for a list
// that holds 12 items and renders once a day
const packed = bitPack(items);  // unreadable,
const memo = new LRU(10000);    // unnecessary`,
    fix: "Write clear code first; measure with a profiler; optimize only proven hotspots. 'Make it work, make it right, make it fast' — in that order.",
    fixRef: "→ profile → optimize the 3% that actually matters",
  },
  {
    name: "Golden Hammer",
    icon: "🔨",
    smell: "'When all you have is a hammer, everything looks like a nail.' Forcing one favorite tool/pattern onto every problem regardless of fit.",
    smellCode: `// microservices for a 3-page CRUD app,
// or a NoSQL store for highly relational data,
// or inheritance for every bit of code reuse`,
    fix: "Choose tools by the problem, not by familiarity. Know trade-offs and keep a varied toolbox.",
    fixRef: "→ right-size the solution to the actual requirements",
  },
  {
    name: "Spaghetti Code",
    icon: "🍝",
    smell: "No clear structure — tangled control flow, deep nesting, global state, and logic that jumps everywhere. Impossible to follow or change safely.",
    smellCode: `if (a) { if (b) { while (c) { if (d) {
  goto cleanup; } else { flag = !flag;
  doStuff(); } } } } // ...300 lines deep`,
    fix: "Apply structure: small functions, early returns, clear layers/modules, and separation of concerns. Refactor toward readable, testable units.",
    fixRef: "→ extract methods, guard clauses, cohesive modules",
  },
];

export default function AntiPatternsVisualizer() {
  const [idx, setIdx] = useState(0);
  const [showFix, setShowFix] = useState(false);
  const p = PATTERNS[idx];

  return (
    <Panel title="Anti-Pattern Catalog — Smell → Refactor" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {PATTERNS.map((ap, i) => (
            <button
              key={ap.name}
              onClick={() => {
                setIdx(i);
                setShowFix(false);
              }}
              className="px-2 py-2 rounded-lg text-xs font-mono border transition-all text-left"
              style={{
                borderColor: idx === i ? ACCENT : "#374151",
                backgroundColor: idx === i ? `${ACCENT}18` : "transparent",
                color: idx === i ? ACCENT : "#9ca3af",
              }}
            >
              {ap.icon} {ap.name}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-text-primary" style={{ fontFamily: "var(--font-heading)" }}>
              {p.icon} {p.name}
            </h3>
            <button
              onClick={() => setShowFix((v) => !v)}
              className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
              style={{
                borderColor: showFix ? "#22c55e60" : ACCENT,
                color: showFix ? "#22c55e" : ACCENT,
                backgroundColor: showFix ? "#22c55e12" : `${ACCENT}12`,
              }}
            >
              {showFix ? "✅ refactor" : "🚩 the smell"} — toggle
            </button>
          </div>

          <AnimatePresence mode="wait">
            {!showFix ? (
              <motion.div key="smell" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <p className="text-xs text-text-secondary leading-relaxed mb-3">{p.smell}</p>
                <pre className="text-[11.5px] font-mono leading-relaxed overflow-x-auto rounded-md border border-red-500/30 bg-red-500/5 p-3 text-[#d1d5db]">
                  {p.smellCode}
                </pre>
              </motion.div>
            ) : (
              <motion.div key="fix" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <p className="text-xs text-text-secondary leading-relaxed mb-3">{p.fix}</p>
                <div className="rounded-md border border-green-500/30 bg-green-500/5 p-3 text-[11.5px] font-mono text-green-300">
                  {p.fixRef}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Anti-patterns are common 'solutions' that look reasonable but make code worse over time. Learn to smell them early — most are cured by the same fundamentals: single responsibility, explicit dependencies, naming, and measuring before optimizing.
        </p>
      </div>
    </Panel>
  );
}
