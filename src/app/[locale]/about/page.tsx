import type { Metadata } from 'next';
import { QuickInquiry } from '@/app/_components/QuickInquiry';

export const metadata: Metadata = {
  title: 'About · How Things Work',
  description: 'Learn about How Things Work — visual, interactive explanations of how technologies work under the hood.',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl py-10 space-y-12">
      <section className="grid gap-8 rounded-3xl border border-border/60 bg-surface/70 p-6 shadow-2xl shadow-black/20 md:grid-cols-[auto_1fr] md:p-8">
        <div className="flex h-24 w-24 items-center justify-center rounded-[28px] border border-border/70 bg-elevated font-black shadow-xl shadow-accent/10">
          <span className="text-4xl text-[#3b82f6]">H</span>
          <span className="text-4xl text-[#a855f7]">T</span>
        </div>
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-accent">Creator and developer</p>
          <h1 className="text-4xl font-extrabold leading-tight text-text-primary">Amit Upadhyay</h1>
          <p className="max-w-2xl text-lg leading-8 text-text-secondary">
            I build educational tools that make difficult engineering ideas easier to see, test, and remember. How Things Work is my visual knowledge
            map for developers who want to understand the machinery behind frameworks, runtimes, cloud services, and architecture patterns.
          </p>          
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-text-primary">About How Things Work</h2>
        <p className="text-text-secondary leading-relaxed">
          This site is a visual guide to the internals developers use every day but rarely get to inspect directly. It explains React, JavaScript,
          .NET, ASP.NET Core, cloud services, architecture patterns, and engineering tradeoffs through diagrams, interaction, and concrete examples.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-text-primary">The idea</h2>
        <p className="text-text-secondary leading-relaxed">
          Most documentation tells you <em>what</em> an API does. This site focuses on <em>how</em> the mechanism behaves underneath: the queues,
          trees, request pipelines, render phases, memory boundaries, and failure modes that shape real systems.
        </p>
        <p className="text-text-secondary leading-relaxed">
          Each topic is built to be approachable without becoming shallow. The goal is practical intuition: the kind you can carry into debugging,
          system design, interviews, code reviews, and production incidents.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-text-primary">Author note</h2>
        <p className="text-text-secondary leading-relaxed">
          The site is written for learners who want more than definitions. When you understand how a render loop, request pipeline, garbage collector,
          cache layer, or distributed system behaves, debugging becomes calmer and design decisions become less mysterious.
        </p>
        <p className="text-text-secondary leading-relaxed">
          For feedback, topic suggestions, collaboration ideas, or corrections, use the enquiry form below or email{' '}
          <a href="mailto:connect@howthingswork.live" className="text-accent underline underline-offset-2 hover:opacity-80">
            connect@howthingswork.live
          </a>
          .
        </p>
      </section>

      <section id="enquiry" className="scroll-mt-10">
        <QuickInquiry />
      </section>
    </div>
  );
}
