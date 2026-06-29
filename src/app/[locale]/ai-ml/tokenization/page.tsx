"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const TokenizationVisualizer = dynamic(() => import("./TokenizationVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// Count tokens BEFORE you send a request — it's what you're billed and limited on.
import { encoding_for_model } from "tiktoken";   // OpenAI BPE; others use SentencePiece
const enc = encoding_for_model("gpt-4o");

const tokens = enc.encode("tokenization isn't free");
tokens.length;     // → fewer tokens than characters; rare words split into pieces

// Budget the context window: prompt + retrieved context + response must all fit.
const BUDGET = 128_000;                       // model's context window (tokens)
const used   = enc.encode(systemPrompt).length
             + retrievedChunks.reduce((s, c) => s + enc.encode(c).length, 0);
const left   = BUDGET - used - maxResponseTokens;
if (left < 0) throw new Error("context overflow — trim or summarize input");

// Rule of thumb (English): ~4 chars ≈ 1 token ≈ ¾ of a word.
// Code, JSON, whitespace, and non-Latin scripts use MORE tokens per character.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Tokens, Not Words",
    body: "LLMs operate on tokens — subword units from a fixed vocabulary — not raw characters or whole words. The tokenizer converts text to a sequence of integer token IDs the model embeds, and converts the model's output IDs back to text. Everything the model reads and writes is tokens.",
  },
  {
    title: "Byte-Pair Encoding (BPE)",
    body: "Vocabularies are built by algorithms like BPE or SentencePiece: starting from characters, they repeatedly merge the most frequent adjacent pairs into new tokens. The result balances vocabulary size against sequence length — common words become single tokens, while rare or novel words break into reusable pieces.",
  },
  {
    title: "Why Token Counts Surprise You",
    body: "Common English words are ~1 token; rare words, names, and made-up words split into several. Whitespace, punctuation, code, JSON, and non-Latin scripts (Chinese, emoji) consume more tokens per character. A rough rule for English: ~4 characters ≈ 1 token ≈ ¾ of a word — but always measure for accuracy.",
  },
  {
    title: "Context Windows",
    body: "A model's context window is a hard limit on total tokens — prompt plus retrieved context plus the generated response must all fit. Modern windows are large (128K to 1M+), but they're still a budget: you pay per token and must trim, chunk, or summarize input to fit. Tokens are simultaneously the unit of pricing and of memory.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Token", definition: "A subword unit from the model's vocabulary — the atomic input/output the model actually processes.", icon: "🧩" },
  { term: "BPE / SentencePiece", definition: "Algorithms that build the vocabulary by merging frequent character/byte pairs into reusable tokens.", icon: "🔤" },
  { term: "Vocabulary", definition: "The fixed set of tokens a model knows (often ~50K–250K). Each maps to an embedding vector.", icon: "📚" },
  { term: "Context Window", definition: "The maximum total tokens (prompt + context + response) a model can handle at once — a token budget.", icon: "🪟" },
  { term: "~4 chars ≈ 1 token", definition: "A rough English heuristic; code, JSON, and non-Latin text use more tokens per character.", icon: "📏" },
  { term: "Token Pricing", definition: "APIs bill per input and output token, so token count directly drives cost (and latency).", icon: "💰" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Context Overflow in a RAG Pipeline",
    scenario: "A RAG app stuffs many retrieved document chunks plus a long system prompt into each request. It works in testing but starts throwing 'context length exceeded' errors on longer documents in production.",
    problem: "The team budgeted by characters or chunk count, not tokens. Prompt + retrieved context + the reserved response space silently exceeded the model's token window, and the failures only appeared with larger inputs.",
    solution: "Count tokens explicitly (tiktoken / the model's tokenizer), set an explicit budget — context window minus reserved response tokens — and trim or rerank retrieved chunks to fit. Summarize or paginate when input is too large. The pipeline now stays safely within the window.",
    takeaway: "Always budget in tokens, not characters or chunk counts. Measure prompt + context + reserved response against the context window so you never overflow at the worst moment.",
  },
  {
    title: "Surprise Bill From a Non-English Workload",
    scenario: "A product translated to several languages saw its LLM costs spike far more than the text length suggested, especially for Chinese, Japanese, and emoji-heavy content.",
    problem: "Token cost was estimated from English character counts, but non-Latin scripts and emoji tokenize into many more tokens per character. The same visible text consumed multiples of the expected tokens, inflating cost and latency.",
    solution: "Measure real token counts per language with the actual tokenizer, factor that into pricing and rate limits, and consider models/tokenizers with better multilingual efficiency. Set per-request token caps so cost is bounded.",
    takeaway: "Tokenization efficiency varies wildly by language and content type. Estimate cost from real token counts per workload — never assume English character ratios hold for code, JSON, or other scripts.",
  },
];

export default function TokenizationPage() {
  return (
    <MotionFade>
      <Section
        title="Tokenization & Context Windows"
        subtitle="How text becomes the tokens LLMs actually process — BPE/SentencePiece vocabularies, why token counts surprise you, and managing the context window as a token budget for cost and memory."
      >
        <TokenizationVisualizer />
        <ConceptExplainer
          overview="LLMs don't read characters or words — they read tokens, subword pieces from a fixed vocabulary built by BPE or SentencePiece. Token count drives both cost (you're billed per token) and memory (the context window is a token budget). Understanding tokenization explains surprising bills, context-overflow errors, and why some languages and content types are far more expensive than they look."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Counting tokens & budgeting context", code: CODE_EXAMPLE }}
          whyItMatters="Tokens are the currency of LLMs — they determine cost, latency, and the hard context limit. Practical AI engineering requires budgeting prompts and RAG context in tokens, and tokenization quirks (rare words, code, non-Latin scripts) explain real production issues. It's also a common AI-interview question once you discuss context windows."
          pitfalls={[
            "Estimating cost/limits by character or word count instead of actual tokens — off by a lot for code and non-Latin text.",
            "Forgetting the response also consumes the context budget — reserve tokens for the output.",
            "Assuming token counts are stable across models — different tokenizers split text differently.",
            "Ignoring that whitespace, formatting, and JSON structure all cost tokens.",
            "Truncating mid-token or mid-context naively, corrupting meaning instead of summarizing/reranking.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
