import CtaFooter from "@/components/cta-footer";
import { SectionHead } from "@/components/kit";
import ProjectCard from "@/components/project-card";
import RecentCode from "@/components/recent-code";
import { SITE } from "@/lib/site";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Case studies" };

const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

export default function Projects() {
  const n = SITE.cards.length;
  return (
    <>
    <main className="mx-auto max-w-6xl px-6 lg:px-10 pt-20 flex flex-col gap-28">
      <section className="flex flex-col gap-10">
        <SectionHead
          eyebrow="Case studies"
          title={`${words[n] ?? n} systems, each with a number I measured`}
          text="Payments, agents, events, evaluation, market data and more. Every figure below came from a run, not an estimate. Load numbers were generated test data, not production traffic."
        />
        <div className="grid gap-5 md:grid-cols-2">
          {SITE.cards.map((p, i) => (
            <ProjectCard key={p.id} p={p} n={i + 1} />
          ))}
        </div>
      </section>
      <RecentCode />
      <Link href="/journey/" className="group flex items-center justify-between rounded-2xl border bg-card p-6 hover:border-white/15 transition-colors">
        <div>
          <p className="eyebrow text-foreground/60">Next</p>
          <p className="mt-1 font-display text-xl">The road so far: timeline, open source and certifications</p>
        </div>
        <ArrowRight className="size-5 text-foreground/60 group-hover:text-foreground" />
      </Link>
    </main>
      <CtaFooter />
    </>
  );
}
