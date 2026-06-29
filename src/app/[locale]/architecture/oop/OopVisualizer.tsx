"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#10b981";

const PILLARS = [
  {
    key: "encapsulation",
    name: "Encapsulation",
    icon: "📦",
    idea: "Bundle data with the methods that operate on it, and hide internal state behind a controlled interface — invariants stay valid because outsiders can't reach in.",
    code: `class BankAccount {
  #balance = 0;                       // private — no direct access
  deposit(amount) {
    if (amount <= 0) throw Error("bad amount"); // invariant
    this.#balance += amount;
  }
  get balance() { return this.#balance; }       // read-only view
}`,
  },
  {
    key: "abstraction",
    name: "Abstraction",
    icon: "🎭",
    idea: "Expose WHAT something does, hide HOW it does it. Callers depend on a simple contract and stay insulated from the messy implementation behind it.",
    code: `interface PaymentGateway { charge(cents: number): Promise<Receipt>; }
// Callers know charge() exists — not the HTTP, retries,
// signing, or webhooks behind it.
function checkout(gw: PaymentGateway) { return gw.charge(999); }`,
  },
  {
    key: "inheritance",
    name: "Inheritance",
    icon: "🧬",
    idea: "Derive a specialized type from a general one to reuse and extend behavior. Powerful but easily overused — prefer composition when the relationship isn't a true IS-A.",
    code: `class Animal { move() { return "..."; } }
class Bird extends Animal {            // Bird IS-A Animal
  move() { return "flies"; }           // override / extend
}
// ⚠ Only inherit for genuine IS-A relationships`,
  },
  {
    key: "polymorphism",
    name: "Polymorphism",
    icon: "🔀",
    idea: "One interface, many implementations. The same call dispatches to different behavior based on the actual runtime type — no if/else on type required.",
    code: `interface Shape { area(): number; }
class Circle    implements Shape { area() { return Math.PI*r*r; } }
class Rectangle implements Shape { area() { return w*h; } }
// Same call, different implementation chosen at runtime:
shapes.forEach(s => console.log(s.area()));`,
  },
];

const SHAPES = [
  { name: "Circle", impl: "Circle.area()", value: "π·5² = 78.5" },
  { name: "Rectangle", impl: "Rectangle.area()", value: "6·4 = 24" },
  { name: "Triangle", impl: "Triangle.area()", value: "½·8·3 = 12" },
];

export default function OopVisualizer() {
  const [idx, setIdx] = useState(0);
  const [dispatched, setDispatched] = useState<number | null>(null);
  const pillar = PILLARS[idx];

  return (
    <Panel title="The Four Pillars of OOP" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {PILLARS.map((p, i) => (
            <button
              key={p.key}
              onClick={() => {
                setIdx(i);
                setDispatched(null);
              }}
              className="px-2 py-2 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: idx === i ? ACCENT : "#374151",
                backgroundColor: idx === i ? `${ACCENT}20` : "transparent",
                color: idx === i ? ACCENT : "#9ca3af",
              }}
            >
              {p.icon} {p.name}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={pillar.key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="rounded-lg border border-border bg-black/30 p-4"
          >
            <p className="text-xs text-text-secondary leading-relaxed mb-3">{pillar.idea}</p>
            <pre className="text-[11.5px] font-mono leading-relaxed overflow-x-auto rounded-md border border-border bg-surface/40 p-3 text-[#d1d5db]">
              {pillar.code}
            </pre>

            {pillar.key === "polymorphism" && (
              <div className="mt-3">
                <div className="text-[11px] font-mono text-text-secondary mb-2">
                  Call <span style={{ color: ACCENT }}>shape.area()</span> on each — watch which implementation runs:
                </div>
                <div className="flex flex-wrap gap-2">
                  {SHAPES.map((s, i) => (
                    <button
                      key={s.name}
                      onClick={() => setDispatched(i)}
                      className="px-3 py-1.5 rounded-md text-xs font-mono border transition-all"
                      style={{
                        borderColor: dispatched === i ? ACCENT : "#374151",
                        backgroundColor: dispatched === i ? `${ACCENT}18` : "transparent",
                        color: dispatched === i ? ACCENT : "#9ca3af",
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
                <div className="mt-2 h-6">
                  <AnimatePresence mode="wait">
                    {dispatched !== null && (
                      <motion.div
                        key={dispatched}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-xs font-mono"
                      >
                        <span className="text-text-secondary">dispatched → </span>
                        <span style={{ color: ACCENT }}>{SHAPES[dispatched].impl}</span>
                        <span className="text-text-secondary"> = {SHAPES[dispatched].value}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Encapsulation guards invariants, abstraction hides complexity, inheritance reuses behavior, and polymorphism lets one call do the right thing for many types. Polymorphism + abstraction are what make Open/Closed and clean architecture possible.
        </p>
      </div>
    </Panel>
  );
}
