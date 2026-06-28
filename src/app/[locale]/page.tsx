"use client";

import dynamic from "next/dynamic";

const DashboardFlow = dynamic(() => import("./DashboardFlow"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full">
      <div className="text-text-muted text-sm font-mono animate-pulse">Loading graph…</div>
    </div>
  ),
});

export default function HomePage() {
  return (
    <div className="relative -m-4 h-[calc(100vh-4rem)] min-h-[640px] lg:-m-10 lg:mb-0">
      <div
        className="absolute inset-0 overflow-hidden"
      >
        <DashboardFlow />
      </div>
    </div>
  );
}
