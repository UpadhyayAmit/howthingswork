"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const AgentsVisualizer = dynamic(() => import("./AgentsVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// An agent = LLM + tools + a loop. Tools are declared as callable functions.
const tools = [
  { name: "search",     description: "Search the web", parameters: { query: "string" } },
  { name: "calculator", description: "Evaluate math",  parameters: { expr: "string" } },
];

let messages = [{ role: "user", content: "What is Tokyo's population x 2?" }];

while (true) {
  // The model decides: answer directly, or call a tool (function calling).
  const res = await llm.chat({ messages, tools });

  if (res.toolCalls?.length) {
    for (const call of res.toolCalls) {
      const result = await runTool(call.name, call.args);   // ACT
      messages.push({ role: "tool", name: call.name, content: result }); // OBSERVE
    }
    continue;                          // loop back so the model can REASON again
  }
  return res.content;                  // no tool call → final ANSWER
}
// Always cap iterations + budget to prevent infinite/runaway loops.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "An LLM in a Loop With Tools",
    body: "A bare LLM can only produce text. An agent wraps it in a loop and gives it tools — functions it can call (search, calculator, code execution, database queries, APIs). This lets the model take actions in the world and incorporate real results, not just answer from memory.",
  },
  {
    title: "The ReAct Pattern",
    body: "The dominant pattern is ReAct (Reason + Act): the model produces a Thought (what should I do next?), an Action (call a tool with arguments), then reads the Observation (the tool's result). It repeats this Thought→Action→Observation cycle, building up information until it can give a final Answer.",
  },
  {
    title: "Tool Use / Function Calling",
    body: "Tools are described to the model (name, purpose, parameter schema). Modern models support structured function calling: the model emits a JSON call to a chosen tool, your code executes it, and the result is fed back. This structured loop is far more reliable than parsing free-text 'actions'.",
  },
  {
    title: "Planning & Multi-Agent Systems",
    body: "More advanced agents plan ahead (decompose a goal into steps), keep memory across steps, and reflect on their own outputs to self-correct. Multi-agent systems assign roles — planner, researcher, coder, critic — and have agents collaborate, which can tackle complex tasks but adds cost and coordination challenges.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Agent", definition: "An LLM placed in a loop with tools and a goal, able to take actions and observe results until done.", icon: "🤖" },
  { term: "ReAct", definition: "Reason + Act: alternating Thought → Action → Observation cycles until a final answer.", icon: "🔁" },
  { term: "Tool / Function Calling", definition: "Declaring callable functions to the model; it emits structured calls your code executes.", icon: "🛠️" },
  { term: "Agent Loop", definition: "The control loop that runs the model, executes tool calls, and feeds results back — with iteration limits.", icon: "♻️" },
  { term: "Planning & Memory", definition: "Decomposing goals into steps and carrying state across iterations for multi-step tasks.", icon: "🗺️" },
  { term: "Multi-Agent", definition: "Multiple specialized agents (planner, researcher, critic) collaborating — powerful but costlier and harder to control.", icon: "👥" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Answering Questions That Need Live Data and Math",
    scenario: "A user asks, 'What's our total revenue this quarter, and how does that compare to the same quarter last year as a percentage?' The answer requires querying a database and doing arithmetic — neither of which an LLM can do reliably alone.",
    problem: "A plain LLM would hallucinate numbers (it has no access to your database and is poor at exact arithmetic). It can't fetch live data or guarantee correct math from parametric memory.",
    solution: "Build an agent with a SQL query tool and a calculator. It reasons about what data it needs, calls the query tool, observes the results, calls the calculator for the percentage, and composes a grounded answer. Each fact and computation comes from a tool, not the model's guesswork.",
    takeaway: "Agents extend LLMs with tools so they can fetch real data and perform exact operations. Offload anything factual or computational to a tool, and let the model orchestrate — not hallucinate — the result.",
  },
  {
    title: "The Runaway Agent Loop",
    scenario: "An autonomous agent given a vague goal kept calling tools in circles, never deciding it was done. It burned through thousands of API calls and a large bill before anyone noticed, and still produced no answer.",
    problem: "Without guardrails, agent loops can fail to terminate — re-reasoning, re-searching, or oscillating between tools indefinitely. Open-ended autonomy plus per-step LLM cost makes runaway loops both likely and expensive.",
    solution: "Add hard limits: a maximum iteration count, a token/cost budget, timeouts, and termination criteria. Constrain the toolset, validate tool inputs, and require the agent to justify continuing. Prefer the simplest workflow that solves the task — full autonomy only where it's truly needed.",
    takeaway: "Agent autonomy must be bounded. Cap iterations, budget, and tools, and define clear stopping conditions — otherwise loops run away in cost and time. Use the least autonomy that gets the job done.",
  },
];

export default function AgentsPage() {
  return (
    <MotionFade>
      <Section
        title="AI Agents & Tool Use"
        subtitle="Turning an LLM into something that can act — the ReAct loop, function calling, agent control loops with guardrails, and multi-agent collaboration."
      >
        <AgentsVisualizer />
        <ConceptExplainer
          overview="An AI agent is an LLM placed in a loop with tools and a goal. Using the ReAct pattern, it reasons, calls tools via function calling, observes the results, and iterates until it can answer — letting a frozen model search, compute, query, and act in the real world. Planning, memory, and multi-agent collaboration extend this, but autonomy must be bounded with iteration and cost limits."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "The agent loop with tools", code: CODE_EXAMPLE }}
          whyItMatters="Agents are the frontier of applied AI — copilots, autonomous workflows, and tool-using assistants are all agents. Understanding the ReAct loop, function calling, and the very real failure modes (runaway loops, cost, reliability) is essential for building practical agentic systems and is an increasingly common AI-engineering interview topic."
          pitfalls={[
            "Unbounded loops — no max iterations/budget/timeout, so agents run away in cost and time.",
            "Too many or overly powerful tools, expanding the failure surface and confusing the model.",
            "Trusting tool inputs/outputs blindly — validate and sandbox (especially code execution and writes).",
            "Reaching for multi-agent autonomy when a simple deterministic workflow would be cheaper and more reliable.",
            "No observability — without logging the thought/action/observation trace, agent failures are impossible to debug.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
