"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import Button from "@/app/_ui/Button";
import Panel from "@/app/_ui/Panel";
import { sleep } from "@/lib/utils";

const ACCENT = "#a855f7";

// 16 rows, stored in physical (insertion) order — unsorted on disk.
const ROWS = [42, 7, 19, 88, 3, 56, 71, 28, 95, 14, 63, 50, 9, 77, 33, 21];
const TARGETS = [88, 9, 33, 71];

export default function IndexingVisualizer() {
  const [useIndex, setUseIndex] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
  const [scanned, setScanned] = useState<Set<number>>(new Set());
  const [found, setFound] = useState<number | null>(null);
  const [examined, setExamined] = useState(0);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState("");

  const reset = useCallback(() => {
    setScanned(new Set());
    setFound(null);
    setExamined(0);
    setPhase("");
    setTarget(null);
  }, []);

  const runQuery = useCallback(
    async (value: number) => {
      if (running) return;
      setRunning(true);
      setTarget(value);
      setScanned(new Set());
      setFound(null);
      setExamined(0);

      if (useIndex) {
        // B-tree: binary-search style traversal over a sorted index → O(log n)
        const sorted = [...ROWS].sort((a, b) => a - b);
        let lo = 0;
        let hi = sorted.length - 1;
        let steps = 0;
        const seen = new Set<number>();
        setPhase("Traversing B-tree index (O(log n))…");
        while (lo <= hi) {
          const mid = Math.floor((lo + hi) / 2);
          const physIdx = ROWS.indexOf(sorted[mid]);
          seen.add(physIdx);
          setScanned(new Set(seen));
          steps++;
          setExamined(steps);
          await sleep(450);
          if (sorted[mid] === value) {
            setFound(physIdx);
            setPhase(`✓ Found via index in ${steps} probes — jumped straight to the row`);
            break;
          }
          if (sorted[mid] < value) lo = mid + 1;
          else hi = mid - 1;
        }
      } else {
        // Full table scan: examine every row in physical order until match → O(n)
        setPhase("Full table scan (O(n)) — checking every row…");
        const seen = new Set<number>();
        for (let i = 0; i < ROWS.length; i++) {
          seen.add(i);
          setScanned(new Set(seen));
          setExamined(i + 1);
          await sleep(220);
          if (ROWS[i] === value) {
            setFound(i);
            setPhase(`✓ Found after scanning ${i + 1} of ${ROWS.length} rows`);
            break;
          }
        }
      }
      setRunning(false);
    },
    [useIndex, running]
  );

  const cost = examined === 0 ? "—" : `${examined} row${examined === 1 ? "" : "s"} read`;

  return (
    <Panel title="B-Tree Index vs Full Table Scan" accentColor={ACCENT}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <button
            onClick={() => {
              setUseIndex(false);
              reset();
            }}
            disabled={running}
            className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
            style={{
              borderColor: !useIndex ? ACCENT : "#374151",
              backgroundColor: !useIndex ? `${ACCENT}20` : "transparent",
              color: !useIndex ? ACCENT : "#9ca3af",
            }}
          >
            No index (full scan)
          </button>
          <button
            onClick={() => {
              setUseIndex(true);
              reset();
            }}
            disabled={running}
            className="px-3 py-1.5 rounded-lg text-xs font-mono border transition-all"
            style={{
              borderColor: useIndex ? ACCENT : "#374151",
              backgroundColor: useIndex ? `${ACCENT}20` : "transparent",
              color: useIndex ? ACCENT : "#9ca3af",
            }}
          >
            B-tree index on column
          </button>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-mono text-text-secondary mr-1">SELECT * WHERE value =</span>
          {TARGETS.map((t) => (
            <Button key={t} variant="secondary" size="sm" onClick={() => runQuery(t)} disabled={running}>
              {t}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={reset} disabled={running}>
            Reset
          </Button>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-black/30 p-4">
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-2">
            users table · {ROWS.length} rows {useIndex ? "(index seeks to candidates)" : "(scanned top→bottom)"}
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {ROWS.map((v, i) => {
              const isScanned = scanned.has(i);
              const isFound = found === i;
              return (
                <motion.div
                  key={i}
                  animate={isFound ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                  className="h-10 rounded-md border flex items-center justify-center text-xs font-mono"
                  style={{
                    borderColor: isFound ? "#22c55e" : isScanned ? ACCENT : "#374151",
                    backgroundColor: isFound ? "#22c55e22" : isScanned ? `${ACCENT}18` : "#1a1a1a",
                    color: isFound ? "#22c55e" : isScanned ? ACCENT : "#6b7280",
                  }}
                >
                  {v}
                </motion.div>
              );
            })}
          </div>
          <div className="mt-3 h-5 text-center">
            {phase && (
              <span className="text-xs font-mono" style={{ color: found !== null ? "#22c55e" : ACCENT }}>
                {phase}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat label="Strategy" value={useIndex ? "Index Seek" : "Seq Scan"} color={ACCENT} />
          <Stat label="Rows Read" value={cost} color={examined > 8 ? "#ef4444" : examined > 0 ? "#22c55e" : "#6b7280"} />
          <Stat label="Complexity" value={useIndex ? "O(log n)" : "O(n)"} color={useIndex ? "#22c55e" : "#eab308"} />
        </div>

        <p className="text-xs text-text-secondary font-mono leading-relaxed">
          Without an index the database reads every row until it finds a match — fine for 16 rows, catastrophic for 16 million. A B-tree index keeps the column sorted, so it narrows the search by half each step (O(log n)) and seeks straight to the row. Run the same query in both modes and compare "Rows Read".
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
