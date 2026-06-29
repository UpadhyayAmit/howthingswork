"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#8b5cf6";

type Act = "relu" | "sigmoid" | "tanh";

const W1 = [
  [0.9, -0.6],
  [-0.4, 0.8],
  [0.5, 0.5],
];
const B1 = [0.1, -0.2, 0.0];
const WO = [0.7, -0.5, 0.9];
const BO = 0.1;

function activate(z: number, fn: Act) {
  if (fn === "relu") return Math.max(0, z);
  if (fn === "sigmoid") return 1 / (1 + Math.exp(-z));
  return Math.tanh(z);
}
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export default function NeuralNetVisualizer() {
  const [x1, setX1] = useState(0.6);
  const [x2, setX2] = useState(0.3);
  const [fn, setFn] = useState<Act>("relu");
  const [layer, setLayer] = useState(-1);

  const { hidden, output } = useMemo(() => {
    const hidden = W1.map((w, i) => activate(w[0] * x1 + w[1] * x2 + B1[i], fn));
    const output = sigmoid(hidden.reduce((s, h, i) => s + h * WO[i], BO));
    return { hidden, output };
  }, [x1, x2, fn]);

  const forward = useCallback(async () => {
    for (let l = 0; l <= 2; l++) {
      setLayer(l);
      await sleep(550);
    }
    await sleep(400);
    setLayer(-1);
  }, []);

  // positions
  const inputs = [{ y: 60, v: x1, label: "x₁" }, { y: 150, v: x2, label: "x₂" }];
  const hiddenPos = [40, 105, 170];
  const fill = (v: number) => `rgba(139,92,246,${Math.min(0.85, 0.15 + v * 0.7)})`;

  return (
    <Panel title="Neural Network — Forward Pass" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <Button variant="primary" size="sm" onClick={forward}>
            ▶ Forward pass
          </Button>
          <div className="flex gap-1.5">
            {(["relu", "sigmoid", "tanh"] as Act[]).map((a) => (
              <button
                key={a}
                onClick={() => setFn(a)}
                className="px-2 py-1 rounded-md text-[11px] font-mono border transition-all"
                style={{
                  borderColor: fn === a ? ACCENT : "#374151",
                  backgroundColor: fn === a ? `${ACCENT}20` : "transparent",
                  color: fn === a ? ACCENT : "#9ca3af",
                }}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-4 text-xs font-mono">
          <label className="flex-1">
            <div className="flex justify-between text-text-secondary mb-1">
              <span>x₁</span>
              <span style={{ color: ACCENT }}>{x1.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={x1} onChange={(e) => setX1(Number(e.target.value))} className="w-full accent-violet-500" />
          </label>
          <label className="flex-1">
            <div className="flex justify-between text-text-secondary mb-1">
              <span>x₂</span>
              <span style={{ color: ACCENT }}>{x2.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={x2} onChange={(e) => setX2(Number(e.target.value))} className="w-full accent-violet-500" />
          </label>
        </div>

        <div className="rounded-lg border border-border bg-black/30 p-2">
          <svg viewBox="0 0 360 210" className="w-full" style={{ maxHeight: 240 }}>
            {/* edges input→hidden */}
            {inputs.map((inp, ii) =>
              hiddenPos.map((hy, hi) => (
                <line
                  key={`e1-${ii}-${hi}`}
                  x1={50}
                  y1={inp.y}
                  x2={180}
                  y2={hy}
                  stroke={W1[hi][ii] >= 0 ? "#8b5cf6" : "#ef4444"}
                  strokeOpacity={layer >= 1 ? 0.5 : 0.18}
                  strokeWidth={Math.abs(W1[hi][ii]) * 2.5}
                />
              ))
            )}
            {/* edges hidden→output */}
            {hiddenPos.map((hy, hi) => (
              <line
                key={`e2-${hi}`}
                x1={180}
                y1={hy}
                x2={310}
                y2={105}
                stroke={WO[hi] >= 0 ? "#8b5cf6" : "#ef4444"}
                strokeOpacity={layer >= 2 ? 0.5 : 0.18}
                strokeWidth={Math.abs(WO[hi]) * 2.5}
              />
            ))}

            {/* input nodes */}
            {inputs.map((inp, ii) => (
              <g key={`in-${ii}`}>
                <motion.circle cx={50} cy={inp.y} r={18} fill={fill(inp.v)} stroke={layer === 0 ? "#fff" : ACCENT} strokeWidth={layer === 0 ? 2 : 1} animate={layer === 0 ? { scale: [1, 1.12, 1] } : {}} style={{ transformOrigin: `${50}px ${inp.y}px` }} />
                <text x={50} y={inp.y + 4} textAnchor="middle" fontSize="10" fill="#fff" fontFamily="monospace">
                  {inp.v.toFixed(1)}
                </text>
              </g>
            ))}
            {/* hidden nodes */}
            {hiddenPos.map((hy, hi) => (
              <g key={`h-${hi}`}>
                <motion.circle cx={180} cy={hy} r={18} fill={fill(hidden[hi])} stroke={layer === 1 ? "#fff" : ACCENT} strokeWidth={layer === 1 ? 2 : 1} animate={layer === 1 ? { scale: [1, 1.12, 1] } : {}} style={{ transformOrigin: `${180}px ${hy}px` }} />
                <text x={180} y={hy + 4} textAnchor="middle" fontSize="9" fill="#fff" fontFamily="monospace">
                  {hidden[hi].toFixed(2)}
                </text>
              </g>
            ))}
            {/* output node */}
            <g>
              <motion.circle cx={310} cy={105} r={20} fill={fill(output)} stroke={layer === 2 ? "#fff" : ACCENT} strokeWidth={layer === 2 ? 2 : 1} animate={layer === 2 ? { scale: [1, 1.12, 1] } : {}} style={{ transformOrigin: `310px 105px` }} />
              <text x={310} y={109} textAnchor="middle" fontSize="10" fill="#fff" fontFamily="monospace">
                {output.toFixed(2)}
              </text>
            </g>

            {/* layer labels */}
            <text x={50} y={200} textAnchor="middle" fontSize="9" fill="#6b7280" fontFamily="monospace">input</text>
            <text x={180} y={200} textAnchor="middle" fontSize="9" fill="#6b7280" fontFamily="monospace">hidden ({fn})</text>
            <text x={310} y={200} textAnchor="middle" fontSize="9" fill="#6b7280" fontFamily="monospace">output</text>
          </svg>
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Each neuron computes a weighted sum of its inputs plus a bias, then applies a non-linear activation (ReLU, sigmoid, tanh). Signals flow forward layer by layer to produce an output. Drag the inputs and watch every downstream value recompute. Training (backpropagation) nudges the weights to reduce error — here the weights are fixed so you can see the forward math clearly. Without the non-linear activation, stacked layers would collapse into a single linear function.
        </p>
      </div>
    </Panel>
  );
}
