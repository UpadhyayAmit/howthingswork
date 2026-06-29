"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const RepositoryVisualizer = dynamic(() => import("./RepositoryVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// Repository = a collection-like abstraction over storage.
interface IOrderRepository {
  getById(id: OrderId): Promise<Order | null>;
  add(order: Order): void;       // staged, not yet saved
  remove(order: Order): void;
}

// Unit of Work = one transaction across many repositories.
interface IUnitOfWork {
  orders: IOrderRepository;
  customers: ICustomerRepository;
  commit(): Promise<void>;       // flush ALL changes atomically
}

// Application code knows nothing about SQL or transactions:
async function placeOrder(uow: IUnitOfWork, cmd: PlaceOrderCmd) {
  const customer = await uow.customers.getById(cmd.customerId);
  const order = customer.placeOrder(cmd.items);
  uow.orders.add(order);
  customer.recordOrder(order.id);
  await uow.commit();            // order INSERT + customer UPDATE in one tx
}

// NOTE: EF Core's DbContext already IS a Unit of Work, and DbSet<T>
// is a generic repository — don't blindly wrap them in another layer.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "The Repository Abstraction",
    body: "A repository exposes a collection-like interface for a domain type — getById, add, remove, query — and hides how data is actually stored. Business code talks to IOrderRepository, not to SQL, an ORM, or an HTTP API. The persistence technology becomes a swappable detail.",
  },
  {
    title: "Why It Helps: Decoupling & Testability",
    body: "Because the rest of the app depends on an interface, you can swap a SqlOrderRepository for an InMemoryOrderRepository in tests — fast, deterministic, no database. Data-access concerns stay in one place instead of being smeared through the codebase.",
  },
  {
    title: "Unit of Work: One Transaction",
    body: "Real operations touch multiple repositories (insert an order AND update the customer). The Unit of Work tracks all those changes in memory and commits them together as a single atomic transaction — so either everything persists or nothing does. It owns the transaction boundary the repositories share.",
  },
  {
    title: "Commit or Rollback Atomically",
    body: "Staged changes live in memory until commit() flushes them in one transaction. If anything fails, rollback discards them all and the database is untouched. This keeps invariants that span entities (an order and its customer's balance) consistent without scattering transaction code through business logic.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Repository", definition: "A collection-like abstraction over persistence for one aggregate/type, hiding the storage mechanism.", icon: "🗂️" },
  { term: "Unit of Work", definition: "Tracks changes across repositories and commits them as one atomic transaction (or rolls them all back).", icon: "📦" },
  { term: "Transaction Boundary", definition: "The scope within which changes are all-or-nothing. The Unit of Work owns it so business code doesn't.", icon: "🔒" },
  { term: "Persistence Ignorance", definition: "Domain and application code that knows nothing about how (or where) data is stored.", icon: "🙈" },
  { term: "Generic vs Specific Repo", definition: "A generic Repository<T> covers CRUD; specific repositories add query methods that fit the domain.", icon: "🧬" },
  { term: "ORM as Unit of Work", definition: "EF Core's DbContext is already a Unit of Work and DbSet<T> a repository — wrapping them can be redundant.", icon: "♻️" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Half-Saved State After a Crash",
    scenario: "Placing an order inserts an order row and then updates the customer's loyalty points in a separate call. A failure between the two leaves orders saved but points never credited — data drifts out of sync.",
    problem: "The two writes weren't in one transaction. Each repository (or service) managed its own save, so a partial failure left the database in an inconsistent state with no atomic boundary around the operation.",
    solution: "Wrap both repositories in a Unit of Work and call commit() once. The order INSERT and customer UPDATE now run in a single transaction — either both succeed or both roll back. The business code expresses intent; the Unit of Work guarantees atomicity.",
    takeaway: "When one operation changes multiple things that must stay consistent, a Unit of Work gives you a single transaction boundary — no more partially-applied changes from a mid-operation failure.",
  },
  {
    title: "The Redundant Repository Over EF Core",
    scenario: "A team wraps EF Core's DbContext in a hand-rolled generic Repository<T> and IUnitOfWork 'for clean architecture'. The wrapper leaks IQueryable anyway, blocks useful EF features, and adds boilerplate for every entity.",
    problem: "DbContext already implements the Unit of Work pattern and DbSet<T> already is a repository. The extra layer duplicated existing behavior, hid the ORM's strengths, and became a leaky, maintenance-heavy abstraction that bought nothing.",
    solution: "Use DbContext directly as the Unit of Work and DbSet as repositories, and add small, specific repository interfaces only where they earn their keep — to encapsulate complex queries or to provide a test seam for a particular aggregate.",
    takeaway: "Don't add a repository layer reflexively. If your ORM already provides Unit of Work and repository semantics, abstract only where you get real value (testing seams, complex queries) rather than wrapping for ceremony.",
  },
];

export default function RepositoryPatternPage() {
  return (
    <MotionFade>
      <Section
        title="Repository & Unit of Work"
        subtitle="Abstracting data access behind a collection-like interface, and committing changes across repositories as one atomic transaction — for decoupling, testability, and consistency."
      >
        <RepositoryVisualizer />
        <ConceptExplainer
          overview="The Repository pattern hides persistence behind a collection-like interface so business code depends on an abstraction, not on SQL or an ORM. The Unit of Work coordinates changes across multiple repositories and commits them in a single atomic transaction. Together they decouple the domain from infrastructure, make logic testable with in-memory fakes, and keep multi-entity changes consistent."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Repository + Unit of Work", code: CODE_EXAMPLE }}
          whyItMatters="Repository and Unit of Work are staples of layered and clean architectures, especially in .NET, and they come up constantly in design discussions. Knowing when they add value (test seams, complex queries, atomic multi-entity writes) — and when they're redundant over an ORM that already provides them — is a mark of practical seniority."
          pitfalls={[
            "Wrapping an ORM that's already a Unit of Work (EF Core's DbContext) in another redundant layer.",
            "Leaky repositories that expose IQueryable, pushing query logic and ORM details back to callers.",
            "A repository per table instead of per aggregate — fragmenting consistency boundaries.",
            "Managing transactions inside individual repositories, so multi-repo operations aren't atomic.",
            "Generic Repository<T> with dozens of one-off methods that becomes a thin, leaky pass-through.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
