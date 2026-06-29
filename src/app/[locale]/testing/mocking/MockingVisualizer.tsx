"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Panel from "@/app/_ui/Panel";

const ACCENT = "#06b6d4";

type Double = "stub" | "mock" | "fake" | "spy";

const DOUBLES: Record<Double, { name: string; purpose: string; code: string; verifies: string; color: string }> = {
  stub: {
    name: "Stub",
    purpose: "Returns canned answers so the test can proceed. State-based — you don't assert on it.",
    code: `var gateway = new Mock<IPaymentGateway>();
gateway.Setup(g => g.Charge(It.IsAny<decimal>()))
       .Returns(new Receipt(ok: true));   // canned answer`,
    verifies: "Asserts on the SUT's OUTPUT (e.g. order.Status == Paid), not on the stub.",
    color: "#22c55e",
  },
  mock: {
    name: "Mock",
    purpose: "Pre-programmed with expectations. Interaction-based — the test verifies it was called correctly.",
    code: `var mailer = new Mock<IMailer>();
sut.PlaceOrder(order);
mailer.Verify(m => m.Send(order.Email), Times.Once);  // verify INTERACTION`,
    verifies: "Asserts the SUT CALLED the dependency the right way (args, count). Fails if not.",
    color: "#a855f7",
  },
  fake: {
    name: "Fake",
    purpose: "A real, lightweight working implementation — usable but not production-grade (e.g. in-memory).",
    code: `class InMemoryOrderRepo : IOrderRepo {
  private readonly List<Order> _db = new();
  public void Add(Order o) => _db.Add(o);    // actually works
  public Order Get(Guid id) => _db.First(o => o.Id == id);
}`,
    verifies: "Behaves like the real thing — query it after to assert state was persisted.",
    color: "#eab308",
  },
  spy: {
    name: "Spy",
    purpose: "Wraps a real object (or records calls) so you can assert how it was used afterward.",
    code: `var spy = new Mock<IMailer> { CallBase = true };
sut.PlaceOrder(order);
spy.Verify(m => m.Send(It.IsAny<string>()));  // record + assert later`,
    verifies: "Records invocations for post-hoc assertions, optionally calling the real method.",
    color: "#3b82f6",
  },
};

export default function MockingVisualizer() {
  const [d, setD] = useState<Double>("stub");
  const dbl = DOUBLES[d];

  return (
    <Panel title="Test Doubles — Stub · Mock · Fake · Spy" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DOUBLES) as Double[]).map((k) => (
            <button
              key={k}
              onClick={() => setD(k)}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
              style={{
                borderColor: d === k ? DOUBLES[k].color : "#374151",
                backgroundColor: d === k ? `${DOUBLES[k].color}20` : "transparent",
                color: d === k ? DOUBLES[k].color : "#9ca3af",
              }}
            >
              {DOUBLES[k].name}
            </button>
          ))}
        </div>

        {/* SUT + dependency diagram */}
        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="flex items-center justify-center gap-3">
            <div className="rounded-lg border px-3 py-2 text-center" style={{ borderColor: ACCENT, backgroundColor: `${ACCENT}12` }}>
              <div className="text-xs font-mono font-bold" style={{ color: ACCENT }}>OrderService</div>
              <div className="text-[9px] font-mono text-text-secondary">system under test</div>
            </div>
            <div className="text-center">
              <div className="text-text-secondary text-xs">──→</div>
              <div className="text-[9px] font-mono text-text-secondary">depends on</div>
            </div>
            <motion.div
              key={d}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-lg border px-3 py-2 text-center"
              style={{ borderColor: dbl.color, backgroundColor: `${dbl.color}15` }}
            >
              <div className="text-xs font-mono font-bold" style={{ color: dbl.color }}>
                {dbl.name}
              </div>
              <div className="text-[9px] font-mono text-text-secondary">test double</div>
            </motion.div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={d} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-2">
            <p className="text-xs text-text-secondary leading-relaxed">{dbl.purpose}</p>
            <pre className="text-[11px] font-mono leading-relaxed overflow-x-auto rounded-md border border-border bg-surface/40 p-3 text-[#d1d5db]">
              {dbl.code}
            </pre>
            <div className="flex gap-2 text-xs bg-elevated border border-border rounded-md p-3">
              <span style={{ color: dbl.color }}>✔</span>
              <span className="text-text-secondary leading-relaxed">
                <span className="font-semibold" style={{ color: dbl.color }}>What the test verifies: </span>
                {dbl.verifies}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          A test double stands in for a real dependency so a unit test stays fast and deterministic. Stubs/fakes support state-based testing (assert the result); mocks/spies support interaction-based testing (assert the call happened). The trap is over-mocking: mock only what you don't own or can't control (HTTP, time, payment APIs) — mocking everything yields tests that verify your mocks, not your logic.
        </p>
      </div>
    </Panel>
  );
}
