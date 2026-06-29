"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#10b981";

interface Principle {
  letter: string;
  name: string;
  oneLiner: string;
  violates: string;
  follows: string;
  fix: string;
}

const PRINCIPLES: Principle[] = [
  {
    letter: "S",
    name: "Single Responsibility",
    oneLiner: "A class should have one reason to change.",
    violates: `class Report {
  generate() { /* build data */ }
  formatHtml() { /* presentation */ }
  saveToDisk() { /* persistence */ }   // 3 reasons to change
  email() { /* delivery */ }
}`,
    follows: `class Report { generate() { /* data only */ } }
class HtmlFormatter { format(r) { /* ... */ } }
class ReportRepository { save(r) { /* ... */ } }
class Mailer { send(r) { /* ... */ } }
// each changes for ONE reason`,
    fix: "Split the four unrelated jobs (data, formatting, persistence, delivery) into focused classes. Now a change to email logic can't break report generation.",
  },
  {
    letter: "O",
    name: "Open/Closed",
    oneLiner: "Open for extension, closed for modification.",
    violates: `class AreaCalc {
  area(shape) {
    if (shape.type === "circle") return ...;
    else if (shape.type === "square") return ...;
    // adding a triangle = EDITING this method
  }
}`,
    follows: `interface Shape { area(): number }
class Circle implements Shape { area() { ... } }
class Square implements Shape { area() { ... } }
// add Triangle as a NEW class — no edits here
const total = shapes.reduce((s, x) => s + x.area(), 0);`,
    fix: "Depend on a Shape abstraction. New shapes are added by writing a new class, not by editing (and risking) the existing calculator.",
  },
  {
    letter: "L",
    name: "Liskov Substitution",
    oneLiner: "Subtypes must be usable wherever the base type is expected.",
    violates: `class Rectangle { setW(w){} setH(h){} }
class Square extends Rectangle {
  setW(w){ this.w = this.h = w; }  // breaks
  setH(h){ this.w = this.h = h; }  // caller's
}                                  // expectations`,
    follows: `interface Shape { area(): number }
class Rectangle implements Shape { area() {...} }
class Square implements Shape { area() {...} }
// no inheritance that breaks the base contract`,
    fix: "Square isn't a behavioral Rectangle (setting width shouldn't change height). Model both as a common Shape instead of forcing a broken IS-A relationship.",
  },
  {
    letter: "I",
    name: "Interface Segregation",
    oneLiner: "Don't force clients to depend on methods they don't use.",
    violates: `interface Worker {
  work(): void;
  eat(): void;   // a RobotWorker is forced
}                // to implement eat() — and throw`,
    follows: `interface Workable { work(): void }
interface Feedable { eat(): void }
class Human implements Workable, Feedable {}
class Robot implements Workable {}  // only what it needs`,
    fix: "Split the fat interface into small, role-based ones. Clients implement only the behavior that actually applies to them.",
  },
  {
    letter: "D",
    name: "Dependency Inversion",
    oneLiner: "Depend on abstractions, not concretions.",
    violates: `class OrderService {
  private db = new MySqlDatabase();  // hard-wired
  save(o) { this.db.insert(o); }     // can't test
}                                    // or swap DB`,
    follows: `interface OrderStore { save(o): void }
class OrderService {
  constructor(private store: OrderStore) {}  // injected
  save(o) { this.store.save(o); }
}
// pass MySql, Postgres, or an in-memory fake in tests`,
    fix: "High-level OrderService depends on an OrderStore interface, not a concrete database. The dependency is injected, so it's swappable and testable.",
  },
];

export default function SolidVisualizer() {
  const [idx, setIdx] = useState(0);
  const [showFix, setShowFix] = useState(false);
  const p = PRINCIPLES[idx];

  return (
    <Panel title="SOLID — Spot the Violation, See the Fix" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex gap-2">
          {PRINCIPLES.map((pr, i) => (
            <button
              key={pr.letter}
              onClick={() => {
                setIdx(i);
                setShowFix(false);
              }}
              className="w-10 h-10 rounded-lg font-mono font-bold text-sm border transition-all"
              style={{
                borderColor: idx === i ? ACCENT : "#374151",
                backgroundColor: idx === i ? `${ACCENT}20` : "transparent",
                color: idx === i ? ACCENT : "#9ca3af",
              }}
              title={pr.name}
            >
              {pr.letter}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-text-primary" style={{ fontFamily: "var(--font-heading)" }}>
              <span style={{ color: ACCENT }}>{p.letter}</span> — {p.name}
            </h3>
            <button
              onClick={() => setShowFix((v) => !v)}
              className="text-xs font-mono px-2.5 py-1 rounded-md border transition-all"
              style={{
                borderColor: showFix ? ACCENT : "#ef444460",
                color: showFix ? ACCENT : "#ef4444",
                backgroundColor: showFix ? `${ACCENT}15` : "#ef444410",
              }}
            >
              {showFix ? "✅ follows" : "❌ violates"} — toggle
            </button>
          </div>
          <p className="text-xs text-text-secondary mb-3">{p.oneLiner}</p>

          <AnimatePresence mode="wait">
            <motion.pre
              key={String(idx) + String(showFix)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="text-[11.5px] font-mono leading-relaxed overflow-x-auto rounded-md border p-3"
              style={{
                borderColor: showFix ? `${ACCENT}40` : "#ef444430",
                backgroundColor: showFix ? `${ACCENT}08` : "#ef444408",
                color: "#d1d5db",
              }}
            >
              {showFix ? p.follows : p.violates}
            </motion.pre>
          </AnimatePresence>

          <AnimatePresence>
            {showFix && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 flex gap-2 text-xs text-text-secondary bg-elevated border border-border rounded-md p-3"
              >
                <span style={{ color: ACCENT }}>💡</span>
                <span className="leading-relaxed">{p.fix}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Pick a letter, read the ❌ violation, then toggle to the ✅ fix. Every SOLID principle is ultimately about isolating change so one edit can't ripple into unrelated code.
        </p>
      </div>
    </Panel>
  );
}
