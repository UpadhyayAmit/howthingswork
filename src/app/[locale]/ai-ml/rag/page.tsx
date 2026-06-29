"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const RagVisualizer = dynamic(() => import("./RagVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// RAG at query time: retrieve relevant context, then generate grounded in it.
async function answer(question: string) {
  // 1) Embed the question and find the most similar chunks in the vector store
  const qVec = await embed(question);
  const chunks = await vectorDB.search(qVec, { topK: 4 });   // nearest neighbors

  // 2) (optional) Rerank for precision — a cross-encoder scores query↔chunk pairs
  const top = await rerank(question, chunks).then(r => r.slice(0, 3));

  // 3) Augment the prompt with retrieved context + explicit grounding instructions
  const prompt = \`Answer using ONLY the context. If it's not there, say you don't know.

Context:
\${top.map(c => "- " + c.content).join("\\n")}

Question: \${question}\`;

  // 4) Generate — the model answers from the provided sources, and can cite them
  return llm.complete(prompt);
}

// Offline (indexing) step, done once: load → CHUNK → embed → store in vector DB.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Why RAG Exists",
    body: "An LLM only knows what was in its training data — it's frozen, has a knowledge cutoff, can't see your private documents, and will confidently hallucinate when it doesn't know. RAG fixes this by retrieving relevant, current information at query time and giving it to the model as context, without any retraining.",
  },
  {
    title: "Indexing (Offline)",
    body: "First you prepare a knowledge base: load your documents, split them into chunks (passages sized to balance precision and context), embed each chunk into a vector, and store them in a vector database. This one-time pipeline turns your corpus into searchable semantic vectors.",
  },
  {
    title: "Retrieve & Augment (Per Query)",
    body: "At query time, embed the user's question and find the most similar chunks via nearest-neighbor search — often followed by reranking for precision. The top chunks are injected into the prompt as context, with instructions telling the model to answer from that context and admit when the answer isn't there.",
  },
  {
    title: "Generate & Cite",
    body: "The LLM generates an answer grounded in the retrieved passages, ideally citing sources. Because the facts come from your real, current data, answers are accurate, attributable, and updatable (re-index, don't retrain). The quality ceiling is set by retrieval: bad chunks in → bad answer out.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "RAG", definition: "Retrieval-Augmented Generation: fetch relevant context at query time and feed it to the LLM to ground its answer.", icon: "📚" },
  { term: "Chunking", definition: "Splitting documents into passages sized for retrieval — too big loses precision, too small loses context.", icon: "✂️" },
  { term: "Retrieval (top-k)", definition: "Nearest-neighbor search returning the k most relevant chunks for the query embedding.", icon: "🔎" },
  { term: "Reranking", definition: "A second, more precise model that re-scores retrieved chunks to push the best ones to the top.", icon: "🥇" },
  { term: "Grounding", definition: "Instructing the model to answer only from provided context (and admit gaps), reducing hallucination.", icon: "⚓" },
  { term: "Evaluation", definition: "Measuring retrieval quality (recall/precision) and answer faithfulness/relevance to detect regressions.", icon: "📐" },
];

const USE_CASES: UseCase[] = [
  {
    title: "A Support Bot That Knows Your Docs",
    scenario: "A company wants an AI assistant that answers customer questions from its own help center, pricing, and policies — accurately and with citations — not generic guesses from the model's training data.",
    problem: "A bare LLM doesn't know the company's specifics, can't see internal docs, and hallucinates plausible-but-wrong policies. Fine-tuning on the docs is expensive, slow to update, and still prone to making things up.",
    solution: "Build a RAG pipeline: index the docs into a vector store, and at query time retrieve the most relevant passages and inject them into the prompt with grounding instructions. The bot answers from real content, cites sources, and stays current — just re-index when docs change.",
    takeaway: "RAG is the standard way to give an LLM private, current knowledge with citations and far less hallucination — without the cost and staleness of fine-tuning. Update knowledge by re-indexing, not retraining.",
  },
  {
    title: "Garbage Retrieval, Garbage Answer",
    scenario: "A RAG system returns confident but wrong answers. Investigation shows it retrieves irrelevant chunks because documents were split mid-sentence and the top-k results don't actually contain the answer.",
    problem: "The team focused on the LLM and prompt, but the failure was upstream: poor chunking and weak retrieval fed the model irrelevant context, so even a great model produced bad answers. RAG quality is bounded by retrieval quality.",
    solution: "Fix the retrieval layer: chunk on semantic boundaries with sensible overlap, improve the embedding model, add a reranker to boost precision, and evaluate retrieval (does the answer-bearing chunk appear in top-k?). Better context in yields accurate, grounded answers out.",
    takeaway: "RAG lives and dies by retrieval. Invest in chunking, embeddings, reranking, and retrieval evaluation — the LLM can only be as good as the context you give it.",
  },
];

export default function RagPage() {
  return (
    <MotionFade>
      <Section
        title="RAG Architecture"
        subtitle="Grounding LLMs in your own data — chunking and indexing, embedding-based retrieval, reranking, prompt augmentation, and why retrieval quality decides everything."
      >
        <RagVisualizer />
        <ConceptExplainer
          overview="Retrieval-Augmented Generation gives an LLM knowledge it wasn't trained on by retrieving relevant context at query time and injecting it into the prompt. An offline step chunks, embeds, and indexes your documents; at query time it embeds the question, retrieves (and reranks) the best chunks, and the model answers grounded in them — accurate, current, and citable, with far less hallucination and no retraining."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "RAG retrieve-then-generate", code: CODE_EXAMPLE }}
          whyItMatters="RAG is the most common pattern for production LLM applications — chatbots over docs, search assistants, copilots — because it delivers grounded, up-to-date, citable answers without the cost and staleness of fine-tuning. Understanding the retrieve-then-generate pipeline (and that retrieval quality is the bottleneck) is essential for AI engineering and a top interview topic."
          pitfalls={[
            "Treating RAG as an LLM/prompt problem when most failures are in retrieval (chunking, embeddings, top-k).",
            "Bad chunking — splitting mid-thought or chunks too large/small — so retrieved context is irrelevant or diluted.",
            "No grounding instructions, so the model blends retrieved facts with hallucinated ones.",
            "Skipping reranking and evaluation, so silent retrieval regressions go unnoticed.",
            "Stuffing too many chunks into the prompt — cost, latency, and 'lost in the middle' degrade answers.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
