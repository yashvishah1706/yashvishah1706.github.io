import CtaFooter from "@/components/cta-footer";
import BlurFade from "@/components/magicui/blur-fade";
import { Icons } from "@/components/icons";
import { Chip, Eyebrow, Panel, SectionHead, btnGhost, btnOutline } from "@/components/kit";
import ProjectCard from "@/components/project-card";
import { P, SITE } from "@/lib/site";
import { ArrowRight, ArrowUpRight, FileText } from "lucide-react";
import Link from "next/link";

const featured = SITE.cards.filter((c) => c.featured).slice(0, 3);

export default function Home() {
  return (
    <>
    <main className="mx-auto max-w-6xl px-6 lg:px-10 pt-16 sm:pt-20 flex flex-col gap-28">
      {/* Hero */}
      <section aria-label="Introduction" className="grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:items-center">
        <div className="flex flex-col gap-6">
          <BlurFade delay={0.04}>
            <div className="inline-flex w-fit items-center gap-2.5 rounded-full border bg-white/[0.03] px-4 py-2">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--green)] opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-[var(--green)]" />
              </span>
              <span className="eyebrow text-foreground/75 tracking-[0.18em]">Recent graduate · {P.status}</span>
            </div>
          </BlurFade>
          <BlurFade delay={0.08}>
            <h1 className="text-6xl sm:text-7xl xl:text-8xl font-medium uppercase leading-[0.92] tracking-tight">
              {P.name.split(" ").map((w) => (
                <span key={w} className="block">
                  {w}
                </span>
              ))}
            </h1>
          </BlurFade>
          <BlurFade delay={0.12}>
            <p className="font-display text-xl sm:text-[1.4rem] text-[var(--blue)]">{P.headline}</p>
          </BlurFade>
          <BlurFade delay={0.16}>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground text-pretty">{P.pitch}</p>
          </BlurFade>
          <BlurFade delay={0.2}>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/ask/" className={btnOutline}>
                Interview my digital twin <ArrowRight className="size-4" />
              </Link>
              <a href={P.links.github} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                <Icons.github className="size-4" /> GitHub
              </a>
              <a href={P.links.linkedin} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                <Icons.linkedin className="size-4" /> LinkedIn
              </a>
              {P.hasResume && (
                <a href={`/${P.links.resume}`} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                  <FileText className="size-4" /> Resume
                </a>
              )}
            </div>
          </BlurFade>
        </div>

        {/* Twin card with photo */}
        <BlurFade delay={0.1}>
          <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border bg-[#0b1020] shadow-2xl shadow-[#3d5af1]/15">
            <div className="relative aspect-[4/5]">
              {P.photoCard ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/${P.photoCard}`} alt={P.name} className="absolute inset-0 size-full object-cover object-top" />
              ) : (
                <div className="absolute inset-0 grid place-items-center font-display text-7xl text-white/80">YS</div>
              )}
              <div className="absolute inset-0 bg-linear-to-t from-[#07090f] via-[#07090f]/10 to-transparent" />
              <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                <span className="eyebrow rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-foreground/85 backdrop-blur">Digital twin</span>
                <span className="eyebrow inline-flex items-center gap-1.5 rounded-full border border-[var(--green)]/40 bg-black/40 px-3 py-1.5 text-[var(--green)] backdrop-blur">
                  <span className="size-1.5 rounded-full bg-[var(--green)]" /> Online
                </span>
              </div>
              <Link
                href="/ask/"
                className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-xl border border-white/15 bg-black/55 px-4 py-3.5 backdrop-blur hover:bg-black/70 transition-colors"
              >
                <span className="eyebrow text-foreground/90">Ask anything about my work</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </BlurFade>
      </section>

      {/* Highlights strip */}
      <section aria-label="Highlights" className="-mt-12">
        <Panel className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 overflow-hidden">
          {P.stats.map((s) => (
            <div key={s.label} className="p-6 sm:p-7">
              <div className="font-display text-4xl font-medium tabular-nums">{s.value}</div>
              <div className="mt-2 text-sm leading-snug text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </Panel>
      </section>

      {/* Selected work */}
      <section className="flex flex-col gap-10">
        <SectionHead
          eyebrow="Selected work"
          title="Three systems, three measured results"
          text="Each one built with tests and a number I measured, not an estimate."
          link={{ href: "/projects/", label: `All ${SITE.cards.length} case studies` }}
        />
        <div className="grid gap-5 lg:grid-cols-3">
          {featured.map((p, i) => (
            <ProjectCard key={p.id} p={p} n={i + 1} />
          ))}
        </div>
      </section>

      {/* Experience + education */}
      <section className="flex flex-col gap-10">
        <SectionHead eyebrow="Experience" title="Where I've worked and studied" />
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col gap-5">
            {P.experience.map((w) => (
              <Panel key={w.org} className="p-6 sm:p-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-xl font-medium">{w.role}</h3>
                  <span className="eyebrow text-foreground/60 tracking-[0.15em]">{w.dates}</span>
                </div>
                <p className="mt-1 text-[var(--blue)]">{w.org}</p>
                <ul className="mt-4 flex flex-col gap-2.5 text-[15px] leading-relaxed text-foreground/80">
                  {w.points.map((pt) => (
                    <li key={pt} className="flex gap-3">
                      <span className="mt-2.5 size-1 flex-none rounded-full bg-foreground/40" aria-hidden />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </div>
          <div className="flex flex-col gap-4">
            <p className="eyebrow text-foreground/60">Education</p>
            {P.education.map((e) => (
              <Panel key={e.school} className="p-6">
                <h3 className="text-lg font-medium">{e.school}</h3>
                <p className="mt-1 text-muted-foreground">{e.degree}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="eyebrow text-foreground/60 tracking-[0.15em]">{e.dates}</span>
                  <span className="chip rounded-md border border-[var(--green)]/40 bg-[var(--green)]/10 px-2 py-1 text-[var(--green)]">{e.detail}</span>
                </div>
              </Panel>
            ))}
          </div>
        </div>
      </section>

      {/* Stack */}
      <section className="flex flex-col gap-10">
        <SectionHead eyebrow="Stack" title="What I work with" text="Grouped by where it lives in a system, not by how it looks on a resume." />
        <Panel className="grid sm:grid-cols-2 lg:grid-cols-3 overflow-hidden [&>*]:border-b [&>*]:sm:border-r">
          {Object.entries(P.skills).map(([group, items]) => (
            <div key={group} className="p-6 sm:p-7">
              <h3 className="eyebrow flex items-center gap-2.5 text-foreground">
                <span className="size-1.5 rounded-full bg-[var(--blue)]" /> {group}
              </h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {items.map((s) => (
                  <span key={s} className="rounded-lg border bg-white/[0.02] px-2.5 py-1 text-sm text-foreground/80">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="p-6 sm:p-7 flex flex-col gap-3">
            <p className="eyebrow text-[var(--green)]">Depth, not logos</p>
            <p className="text-foreground/80 leading-relaxed">
              Want to know where I used something? Ask my digital twin, or open a case study to see the stack each project ran on.
            </p>
            <Link href="/ask/" className="eyebrow mt-auto inline-flex items-center gap-2 text-[var(--blue)] hover:text-white">
              Ask the twin <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </Panel>
      </section>

      {/* Beyond the code */}
      <section className="flex flex-col gap-10">
        <SectionHead eyebrow="Beyond the code" title="Open source and recognition" />
        <div className="grid gap-5 sm:grid-cols-2">
          {P.openSource.map((o) => (
            <a key={o.name} href={o.url} target="_blank" rel="noopener noreferrer" className="group rounded-2xl border bg-card p-6 hover:border-white/15 transition-colors">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">{o.name}</h3>
                <ArrowRight className="size-4 text-foreground/50 group-hover:text-foreground" />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{o.text}</p>
            </a>
          ))}
          {P.achievements.map((a) => (
            <Panel key={a.title} className="p-6">
              <h3 className="text-lg font-medium">{a.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.text}</p>
            </Panel>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Eyebrow tone="muted" className="mr-2">
            Certifications
          </Eyebrow>
          {P.certifications.map((c) => (
            <a key={c.name} href={c.url} target="_blank" rel="noopener noreferrer">
              <Chip className="normal-case tracking-normal text-xs hover:text-white hover:border-white/20">{c.name} ↗</Chip>
            </a>
          ))}
        </div>
      </section>
    </main>
      <CtaFooter />
    </>
  );
}
