"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const OrchestrationVisualizer = dynamic(() => import("./OrchestrationVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

// LangChain (LCEL + tool-calling agent) and Semantic Kernel (.NET) — current APIs.
const CODE_EXAMPLE = `# --- LangChain (Python) — compose with LCEL: prompt | model | parser ---
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_openai import ChatOpenAI

prompt = ChatPromptTemplate.from_messages([
    ("system", "You translate English to French."),
    ("human", "{text}"),
])
chain = prompt | ChatOpenAI(model="gpt-4o") | StrOutputParser()   # one Runnable
chain.invoke({"text": "good morning"})        # also .stream() / .batch() / async

# Tool-using agent (LangGraph powers stateful agents under the hood):
from langchain.agents import create_tool_calling_agent, AgentExecutor
agent = create_tool_calling_agent(llm, [search_tool], agent_prompt)
AgentExecutor(agent=agent, tools=[search_tool]).invoke({"input": "..."})

// --- Semantic Kernel (C#/.NET) — Kernel + plugins + auto function calling ---
var kernel = Kernel.CreateBuilder()
    .AddOpenAIChatCompletion("gpt-4o", apiKey)
    .Build();
kernel.Plugins.AddFromObject(new WeatherPlugin());   // [KernelFunction]-tagged methods

OpenAIPromptExecutionSettings settings = new()
    { FunctionChoiceBehavior = FunctionChoiceBehavior.Auto() };   // auto-invoke tools
var answer = await kernel.InvokePromptAsync(
    "What should I wear in Paris today?", new(settings));`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Why Orchestration Frameworks Exist",
    body: "Building an LLM app from raw API calls means hand-wiring prompts, history, retrieval, tool calls, parsing, retries, and streaming yourself. Orchestration frameworks (LangChain, LlamaIndex, Semantic Kernel) provide reusable, composable building blocks so you assemble apps from parts instead of plumbing — with consistent patterns for models, memory, and tools.",
  },
  {
    title: "Composable Components",
    body: "The core pieces are prompt templates, models, output parsers, memory, retrievers, and tools. LangChain composes them with LCEL — literally piping components together (prompt | model | parser) into a single Runnable that supports invoke, stream, batch, and async uniformly. Swap any component without rewriting the flow.",
  },
  {
    title: "Memory & Tools",
    body: "Memory persists conversation state across turns so the app 'remembers' context. Tools/functions let the model take actions; Semantic Kernel registers them as plugins ([KernelFunction]) and uses automatic function calling (FunctionChoiceBehavior.Auto) to invoke them, while LangChain wires tool-calling agents. This is how chains graduate into agents.",
  },
  {
    title: "From Chains to Graphs",
    body: "Simple linear chains aren't enough for stateful, branching, multi-step agent workflows, so the ecosystem moved toward graph runtimes — LangGraph for LangChain, and agent frameworks in Semantic Kernel — that model an app as nodes and edges with explicit state, loops, and human-in-the-loop checkpoints. These give the control and observability production agents need.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Orchestration Framework", definition: "Libraries (LangChain, Semantic Kernel, LlamaIndex) that compose LLM apps from reusable building blocks.", icon: "🧩" },
  { term: "Chain / LCEL", definition: "Composing components into a pipeline; LangChain pipes them (prompt | model | parser) into one Runnable.", icon: "⛓️" },
  { term: "Prompt Template", definition: "A reusable, parameterized prompt with roles and placeholders (system/human, {input}, chat_history).", icon: "📝" },
  { term: "Memory", definition: "Persisted conversation state injected into the prompt so the app remembers prior turns.", icon: "🧠" },
  { term: "Plugins / Tools", definition: "Functions the model can call; Semantic Kernel marks them [KernelFunction] and auto-invokes them.", icon: "🛠️" },
  { term: "Agent Graph (LangGraph)", definition: "A stateful node/edge runtime for branching, looping, multi-step agent workflows with checkpoints.", icon: "🕸️" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Swapping Models and Adding RAG Without a Rewrite",
    scenario: "A team prototyped a chatbot with direct OpenAI API calls. Now they need to add conversation memory, retrieval over docs, and the ability to switch model providers — and the hand-rolled code is tangled and hard to extend.",
    problem: "Bespoke API plumbing couples the app to one provider and one flow. Adding memory, retrieval, and parsing means rewriting glue code, and changing models touches everything — slow and error-prone.",
    solution: "Adopt an orchestration framework: express the flow as composed components (prompt template → retriever → model → output parser) with a memory module. Swapping providers is a one-line model change, adding RAG is inserting a retriever, and streaming/batching come for free from the framework's runnable interface.",
    takeaway: "Orchestration frameworks turn LLM apps into composable pipelines, so memory, retrieval, parsing, and model choice become swappable parts — far more maintainable than hand-wired API calls.",
  },
  {
    title: "When the Framework Becomes the Problem",
    scenario: "A team wrapped everything in deep framework abstractions. Debugging a wrong answer meant digging through layers of chains and callbacks, and a simple custom step fought the framework's conventions.",
    problem: "Over-relying on heavy abstractions hid what was actually sent to the model, made control flow opaque, and added indirection that outweighed the benefit for a relatively simple app — a common critique of early LangChain usage.",
    solution: "Use the framework deliberately: lean on it for genuinely reusable pieces (prompt templates, retrievers, memory, agent loops), keep the prompts and control flow inspectable, and drop to plain API calls or a graph runtime (LangGraph) where explicit state and debuggability matter more than abstraction.",
    takeaway: "Frameworks help when they remove real plumbing, not when they hide what's happening. Keep prompts and flow observable, and choose the level of abstraction that fits the app's complexity.",
  },
];

export default function OrchestrationPage() {
  return (
    <MotionFade>
      <Section
        title="LangChain / Semantic Kernel"
        subtitle="Frameworks for composing LLM apps — chains and LCEL, prompt templates, memory, plugins/tools, and the move toward stateful agent graphs (LangGraph)."
      >
        <OrchestrationVisualizer />
        <ConceptExplainer
          overview="Orchestration frameworks like LangChain and Semantic Kernel provide reusable building blocks — prompt templates, models, output parsers, memory, retrievers, and tools — so you compose LLM applications instead of hand-wiring API calls. LangChain pipes components with LCEL into uniform Runnables; Semantic Kernel registers plugins on a Kernel with automatic function calling. Both increasingly favor stateful agent graphs (LangGraph) for complex, multi-step workflows."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "LangChain (LCEL) + Semantic Kernel", code: CODE_EXAMPLE }}
          whyItMatters="Orchestration frameworks are how most production LLM apps are built — they standardize prompts, memory, retrieval, tools, and streaming, and power the agent runtimes (LangGraph, SK agents) behind modern AI products. Knowing their building blocks, the LCEL/plugin model, and when abstraction helps vs hurts is core to practical AI engineering and a common interview topic."
          pitfalls={[
            "Over-abstracting a simple app — heavy framework layers can hide the actual prompt and obscure debugging.",
            "Not inspecting the final prompt/tokens sent to the model, making wrong answers hard to diagnose.",
            "Using linear chains for stateful, branching agent flows that really need a graph runtime (LangGraph).",
            "Coupling to fast-moving framework APIs without pinning versions — these libraries evolve quickly.",
            "Letting the framework manage memory/tools you don't understand, causing surprising cost and behavior.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
