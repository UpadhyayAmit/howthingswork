"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const MediatorVisualizer = dynamic(() => import("./MediatorVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// A request and its single handler (MediatR style).
public record CreateOrder(string[] Items) : IRequest<Guid>;

public class CreateOrderHandler : IRequestHandler<CreateOrder, Guid> {
  public async Task<Guid> Handle(CreateOrder cmd, CancellationToken ct) {
    var order = Order.Create(cmd.Items);   // just the business logic
    await _repo.AddAsync(order, ct);
    return order.Id;
  }
}

// Cross-cutting concerns become pipeline behaviors that wrap EVERY handler:
public class ValidationBehavior<TReq, TRes> : IPipelineBehavior<TReq, TRes> {
  public async Task<TRes> Handle(TReq req, RequestHandlerDelegate<TRes> next, CancellationToken ct) {
    Validate(req);            // throws → handler never runs (short-circuit)
    return await next();      // call the next behavior / the handler
  }
}

// The controller stays thin — it knows nothing about handlers:
[HttpPost] public Task<Guid> Post(CreateOrder cmd) => _mediator.Send(cmd);`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "The Mediator Pattern",
    body: "Instead of objects calling each other directly (an N×N web of dependencies), they communicate through a mediator. Senders publish a request; the mediator routes it to the right handler. This collapses many-to-many coupling into many-to-one, so components don't need references to each other.",
  },
  {
    title: "Requests and Handlers",
    body: "Each request type (CreateOrderCommand, GetOrderQuery) maps to exactly one handler. The sender (e.g. a controller) just calls mediator.Send(request) and gets a response — it has no idea which class handles it. Adding a feature means adding a request + handler pair, with no changes to callers.",
  },
  {
    title: "Pipeline Behaviors",
    body: "The mediator wraps every handler in a pipeline of behaviors — logging, validation, caching, transactions, performance timing. Each behavior runs before and after the handler (like middleware), so cross-cutting concerns are written once and applied everywhere, instead of being copy-pasted into every handler.",
  },
  {
    title: "Short-Circuiting",
    body: "A behavior can stop the pipeline before the handler runs. A ValidationBehavior that finds an invalid request throws (or returns a failure) immediately, so the handler is never invoked. This keeps validation, authorization, and caching out of the business logic entirely.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Mediator", definition: "A central object that routes requests to handlers, so senders and handlers don't reference each other.", icon: "🔀" },
  { term: "Request / Handler", definition: "Each request type maps to exactly one handler containing the business logic for it.", icon: "📨" },
  { term: "Pipeline Behavior", definition: "Middleware-like wrappers that run around every handler for cross-cutting concerns (logging, validation).", icon: "🧅" },
  { term: "Thin Controllers", definition: "Controllers just send a request and return the result — no business logic, no handler knowledge.", icon: "🪶" },
  { term: "Notification (Pub/Sub)", definition: "A one-to-many message handled by zero or more handlers — for in-process domain events.", icon: "📢" },
  { term: "Decoupling", definition: "The mediator turns many-to-many dependencies into many-to-one, drastically reducing coupling.", icon: "🧩" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Fat Controllers Bloated With Cross-Cutting Code",
    scenario: "Every controller action repeats the same boilerplate: log the request, validate the DTO, start a transaction, call services, handle errors, log the response. The controllers are huge and the duplication is everywhere.",
    problem: "Cross-cutting concerns are copy-pasted into every action, and controllers mix HTTP concerns with business orchestration. A change to logging or validation policy means editing dozens of files, and it's easy to miss one.",
    solution: "Introduce a mediator: each action becomes mediator.Send(command). Logging, validation, and transaction handling move into pipeline behaviors that wrap every handler automatically. Controllers shrink to one line; the cross-cutting logic lives in exactly one place.",
    takeaway: "A mediator with pipeline behaviors centralizes cross-cutting concerns and slims controllers to dispatch-only. Write logging/validation/transactions once and they apply to every request consistently.",
  },
  {
    title: "Tangled Service-to-Service Dependencies",
    scenario: "OrderService depends on InventoryService, EmailService, and AuditService; those depend on others. The dependency graph is a tangled web, constructors have ten parameters, and it's hard to test or change anything in isolation.",
    problem: "Direct object-to-object calls created dense many-to-many coupling. Each new interaction added another reference, constructors ballooned, and a change in one service rippled across many.",
    solution: "Route interactions through the mediator. When an order is placed, the handler sends commands or publishes an OrderPlaced notification; inventory, email, and audit handlers react independently. Services no longer hold references to each other — they depend only on the mediator and their own requests.",
    takeaway: "Use a mediator to break a many-to-many dependency web into independent request/handler pairs. Components become individually testable and changeable, communicating through messages rather than hard references.",
  },
];

export default function MediatorPage() {
  return (
    <MotionFade>
      <Section
        title="Mediator & MediatR"
        subtitle="Decoupling senders from handlers through a central dispatcher, with pipeline behaviors for cross-cutting concerns — the backbone of thin controllers and clean request handling in .NET."
      >
        <MediatorVisualizer />
        <ConceptExplainer
          overview="The Mediator pattern routes communication through a central object so collaborators don't reference each other directly. In .NET, MediatR popularized it for application architecture: each request maps to one handler, controllers just send requests, and pipeline behaviors wrap every handler with cross-cutting concerns like validation, logging, and transactions — keeping business logic clean and dependencies loose."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Request, handler & pipeline behavior", code: CODE_EXAMPLE }}
          whyItMatters="Mediator (via MediatR) is ubiquitous in modern .NET, especially alongside CQRS and clean architecture, and it's a common interview and code-review topic. It delivers thin controllers, centralized cross-cutting concerns, and loose coupling — but it can also add indirection and 'magic', so knowing when it helps versus when it obscures is the real skill."
          pitfalls={[
            "Over-using it for trivial apps — the indirection (find-the-handler) adds friction with little payoff.",
            "Hiding so much in behaviors that control flow becomes hard to follow ('spooky action at a distance').",
            "Putting real business logic in pipeline behaviors instead of handlers — behaviors are for cross-cutting concerns.",
            "One giant handler doing many things — handlers should stay focused, like single-responsibility use cases.",
            "Treating the mediator as a service locator, resolving arbitrary dependencies through it.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
