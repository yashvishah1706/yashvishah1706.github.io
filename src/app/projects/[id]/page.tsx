import CtaFooter from "@/components/cta-footer";
import { Icons } from "@/components/icons";
import { Chip, Panel, btnGhost } from "@/components/kit";
import { lead, pad2 } from "@/components/project-card";
import { SITE } from "@/lib/site";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamicParams = false;
export function generateStaticParams() {
  return SITE.cards.map((c) => ({ id: c.id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = SITE.cards.find((c) => c.id === id);
  return p ? { title: p.title, description: p.tagline } : {};
}

export default async function CaseStudy({ params }: Props) {
  const { id } = await params;
  const i = SITE.cards.findIndex((c) => c.id === id);
  if (i < 0) notFound();
  const p = SITE.cards[i];
  const next = SITE.cards[(i + 1) % SITE.cards.length];
  const L = lead(p);
  // Base44-style story when written; otherwise the older problem / design / limits fields.
  const story = [
    ["The challenge", p.challenge ?? p.problem],
    ["What I built", p.built ?? p.design],
    [p.result ? "The result" : "Limits", p.result ?? p.limits],
  ].filter((s): s is [string, string] => !!s[1]);

  return (
    <>
    <main className="mx-auto max-w-5xl px-6 lg:px-10 pt-16 flex flex-col gap-10">
      <Link href="/projects/" className="eyebrow inline-flex w-fit items-center gap-2 text-foreground/70 hover:text-foreground">
        <ArrowLeft className="size-3.5" /> All case studies
      </Link>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span className="eyebrow rounded-full border border-[var(--blue)]/50 bg-[var(--blue)]/10 px-3 py-1.5 text-[var(--blue)]">{p.categories[0]}</span>
          <span className="eyebrow text-foreground/60">Case study {pad2(i + 1)}</span>
        </div>
        <h1 className="text-5xl sm:text-6xl font-medium leading-[1.02]">{p.title}</h1>
        <p className="text-lg text-muted-foreground">{p.tagline}</p>
      </div>

      <Panel className="p-7 sm:p-9">
        <div className="flex flex-wrap items-baseline gap-x-4">
          <span className="font-display text-7xl sm:text-8xl font-medium tabular-nums leading-none">{L.metric}</span>
          {L.label && <span className="eyebrow text-[var(--green)]">{L.label}</span>}
        </div>
        <p className="mt-3 text-lg text-foreground/80">{L.sub}</p>
        {(p.leadNote || p.simulated) && (
          <p className="mt-5 border-t pt-4 font-mono text-xs text-muted-foreground">
            {p.leadNote}
            {p.leadNote && p.simulated ? " " : ""}
            {p.simulated ? "Measured on generated test data, not production traffic." : ""}
          </p>
        )}
      </Panel>

      {story.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {story.map(([t, body]) => (
            <Panel key={t} className="p-6">
              <p className="eyebrow text-[var(--blue)]">{t}</p>
              <p className="mt-3 leading-relaxed text-foreground/85">{body}</p>
            </Panel>
          ))}
        </div>
      )}

      <div className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="eyebrow text-foreground/70">Measured details</h2>
          <ul className="mt-4 flex flex-col gap-3 text-lg leading-relaxed">
            {p.highlights.slice(1).map((h) => (
              <li key={h.text} className="flex gap-3">
                <span className="mt-3 size-1.5 flex-none rounded-full bg-[var(--green)]" aria-hidden />
                <span>
                  {h.metric} {h.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="eyebrow text-foreground/70">Stack</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {p.stack.map((s) => (
              <Chip key={s} className="normal-case tracking-normal text-xs">
                {s}
              </Chip>
            ))}
          </div>
          {p.repo && (
            <a href={p.repo.url} target="_blank" rel="noopener noreferrer" className={`${btnGhost} mt-6`}>
              <Icons.github className="size-4" /> Source code
            </a>
          )}
        </div>
      </div>

      <Link href={`/projects/${next.id}/`} className="group mt-6 flex items-center justify-between rounded-2xl border bg-card p-6 hover:border-white/15 transition-colors">
        <div>
          <p className="eyebrow text-foreground/60">Next case study</p>
          <p className="mt-1 font-display text-2xl">{next.title}</p>
        </div>
        <ArrowRight className="size-5 text-foreground/60 group-hover:text-foreground" />
      </Link>
    </main>
      <CtaFooter />
    </>
  );
}
