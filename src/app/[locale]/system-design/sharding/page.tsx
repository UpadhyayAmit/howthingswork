"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const ShardingVisualizer = dynamic(() => import("./ShardingVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// Routing a key to a shard.
//
// ❌ Modulo sharding — simple, but adding a shard remaps EVERY key
function shardOf(key, shardCount) {
  return hash(key) % shardCount;   // 3→4 shards = mass reshuffle
}

// ✅ Consistent hashing — adding a node only moves ~1/N of keys
//    Place nodes and keys on a hash ring; a key belongs to the
//    next node clockwise. Add a node → only its arc is remapped.
function shardOf(key, ring) {
  const h = hash(key);
  return ring.find(node => node.position >= h) ?? ring[0];
}

// Reads can be served by replicas (scales reads, but they may
// be slightly stale). Writes always go to the primary.
const user = await replica.query("SELECT * FROM users WHERE id=?", [id]);
await primary.exec("UPDATE users SET name=? WHERE id=?", [name, id]);`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Partition the Data (Sharding)",
    body: "When one database can't hold all the data or handle all the writes, split it horizontally into shards — each shard owns a disjoint subset of rows. A shard key (e.g. user_id) plus a routing function (hash or range) decides which shard owns each record.",
  },
  {
    title: "Route Every Request",
    body: "Reads and writes first compute the shard key, then route to the single shard that owns that key. Queries that include the shard key are fast (one shard); queries that don't (scatter-gather across all shards) are slow — so the shard key choice shapes performance.",
  },
  {
    title: "Replicate for Reads & Durability",
    body: "Within a shard, the primary takes all writes and streams them to replicas. Replicas serve read traffic (scaling reads) and stand by for failover. Replication is usually asynchronous, so replicas lag the primary by a small window.",
  },
  {
    title: "CAP & Consistency",
    body: "During the replication lag, a read from a replica can return stale data — eventual consistency. CAP says that under a network partition you must choose: stay Consistent (reject reads/writes) or stay Available (serve possibly-stale data). Most systems tune this per operation.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Shard Key", definition: "The field used to route a record to a shard. A good key spreads load evenly and keeps related data co-located.", icon: "🔑" },
  { term: "Replication", definition: "Copying a shard's data to replicas for read scaling and failover. The primary takes writes; replicas follow.", icon: "📋" },
  { term: "Replication Lag", definition: "The delay before a write on the primary appears on replicas. Reads during this window are stale (eventual consistency).", icon: "⏱️" },
  { term: "Consistent Hashing", definition: "A ring-based scheme where adding/removing a shard remaps only ~1/N of keys instead of all of them.", icon: "⭕" },
  { term: "CAP Theorem", definition: "Under a network partition a distributed store can be Consistent or Available, not both. The C-vs-A choice defines its behavior.", icon: "⚖️" },
  { term: "Hot Shard", definition: "A single shard receiving disproportionate traffic because of a skewed shard key (e.g. one celebrity user).", icon: "🔥" },
];

const USE_CASES: UseCase[] = [
  {
    title: "The Celebrity Hot Shard",
    scenario: "A social app shards posts by user_id. Most shards are fine, but the shard holding a few celebrity accounts is constantly overloaded while others sit idle.",
    problem: "Sharding by user_id assumes traffic is evenly distributed across users. Celebrities break that assumption — their shard becomes a hot spot, and you can't relieve it just by adding shards because all their data is on one.",
    solution: "Use a composite or higher-cardinality shard key (e.g. hash of post_id rather than user_id) so a single user's posts spread across shards, and cache hot reads aggressively at the edge. Some systems give hot tenants dedicated shards.",
    takeaway: "Sharding only helps if the shard key spreads load evenly. Skewed access patterns create hot shards that more shards alone won't fix — the key choice is everything.",
  },
  {
    title: "Reading Your Own Write — and Not Seeing It",
    scenario: "A user updates their profile, the write succeeds on the primary, but the very next page load (served by a replica) still shows the old name.",
    problem: "Reads were routed to replicas for scale, but asynchronous replication hadn't caught up yet. The user experienced the system as 'broken' even though it was just eventually consistent.",
    solution: "Apply read-your-writes consistency: route a user's reads to the primary (or a caught-up replica) for a short window after they write, or pin them to the primary via a session token. Use replicas freely for other users' data.",
    takeaway: "Eventual consistency is fine for most reads but jarring when users don't see their own changes. Read-your-writes routing closes that gap without giving up replica read-scaling everywhere else.",
  },
];

export default function ShardingPage() {
  return (
    <MotionFade>
      <Section
        title="Sharding & Replication"
        subtitle="How a database grows past one machine — partitioning data across shards by a key, replicating each shard for read scale and failover, and the consistency trade-offs that follow (CAP, replication lag)."
      >
        <ShardingVisualizer />
        <ConceptExplainer
          overview="When a single database can't keep up, you scale it in two directions. Sharding partitions rows across many machines so each holds a slice of the data and the write load. Replication copies each shard so reads can fan out to replicas and a failed primary can fail over. Together they unlock scale — at the price of distributed-systems consistency trade-offs."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Routing keys & replica reads", code: CODE_EXAMPLE }}
          whyItMatters="Sharding and replication are how every large data store (Cosmos DB, DynamoDB, Cassandra, Vitess, Citus) scales. The choices — shard key, sync vs async replication, where reads are served — determine throughput, latency, and what consistency anomalies your users will hit. It's the heart of distributed-data interview questions."
          pitfalls={[
            "A skewed shard key creates hot shards that adding capacity can't fix.",
            "Modulo sharding: adding one shard remaps almost every key. Use consistent hashing.",
            "Cross-shard queries and transactions are slow and complex (scatter-gather, 2PC) — design to avoid them.",
            "Forgetting replication lag: replica reads can return stale data, breaking 'read your own write'.",
            "Async replication means a primary crash can lose the last un-replicated writes — know your durability guarantees.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
