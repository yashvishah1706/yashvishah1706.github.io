import CtaFooter from "@/components/cta-footer";
import { Icons } from "@/components/icons";
import { Panel, SectionHead } from "@/components/kit";
import { P } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ArrowRight, ArrowUpRight, Award, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Journey" };

// "AI Agents (LinkedIn Learning)" -> name "AI Agents", issuer "LinkedIn Learning".
function splitCert(name: string) {
  const m = name.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  return m ? { name: m[1], by: m[2] } : { name, by: /aws/i.test(name) ? "Amazon Web Services" : /google/i.test(name) ? "Google" : "Certificate" };
}

export default function Journey() {
  return (
    <>
    <main className="mx-auto max-w-5xl px-6 lg:px-10 pt-20 flex flex-col gap-28">
      <section className="flex flex-col gap-12">
        <SectionHead
          eyebrow="The road so far"
          title="From a community stage in 2013 to systems that recover on their own"
          text="Every step below is a place I actually shipped something, or a result I can point at."
        />
        <ol className="relative flex flex-col gap-4">
          <span aria-hidden className="absolute left-[4.6rem] sm:left-[6.6rem] top-3 bottom-3 w-px bg-white/10" />
          {P.timeline.map((t) => {
            const exp = typeof t.exp === "number" ? P.experience[t.exp] : null;
            const now = t.year === "Now";
            return (
              <li key={t.title + t.date} className="relative grid grid-cols-[4rem_1.25rem_1fr] sm:grid-cols-[6rem_1.25rem_1fr] gap-x-0 sm:gap-x-1 items-start">
                <span className={cn("eyebrow pt-6 tracking-[0.15em]", now ? "text-[var(--green)]" : "text-foreground/60")}>{t.year}</span>
                <span className="relative z-10 mt-[1.6rem] flex justify-center">
                  <span className={cn("size-2.5 rounded-full ring-4 ring-[#07090f]", now ? "bg-[var(--green)]" : "bg-[var(--blue)]")} />
                </span>
                <Panel className="ml-3 p-5 sm:p-6">
                  <span className="chip rounded-md border bg-white/[0.03] px-2 py-1 text-foreground/70">{t.tag}</span>
                  <h3 className="mt-3 text-xl font-medium">{t.title}</h3>
                  <p className="mt-0.5 text-[var(--blue)]">{t.org}</p>
                  {t.text && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.text}</p>}
                  {exp && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{exp.points[0]}</p>}
                  <p className="mt-2 font-mono text-[11px] text-foreground/45">{t.date}</p>
                </Panel>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="flex flex-col gap-10">
        <SectionHead eyebrow="Open source" title="Code that lives in other people's repos" />
        <div className="grid gap-5 sm:grid-cols-2">
          {P.openSource.map((o) => (
            <a key={o.name} href={o.url} target="_blank" rel="noopener noreferrer" className="group rounded-2xl border bg-card p-6 hover:border-white/15 transition-colors">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2.5 text-lg font-medium">
                  <Icons.github className="size-4" /> {o.name}
                </h3>
                <ArrowUpRight className="size-4 text-foreground/50 group-hover:text-foreground" />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{o.text}</p>
            </a>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-10">
        <SectionHead eyebrow="Recognition" title="Competitions and community" />
        <div className="grid gap-5 sm:grid-cols-2">
          {P.achievements.map((a) => (
            <Panel key={a.title} className="p-6">
              <h3 className="flex items-center gap-2.5 text-lg font-medium">
                <Trophy className="size-4 text-[var(--green)]" /> {a.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.text}</p>
            </Panel>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-10">
        <SectionHead eyebrow="Certifications" title="Certificates you can verify" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {P.certifications.map((c) => {
            const s = splitCert(c.name);
            return (
              <a key={c.name} href={c.url} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-4 rounded-2xl border bg-card p-5 hover:border-white/15 transition-colors">
                <div className="flex items-center gap-3">
                  <Award className="size-5 flex-none text-[var(--blue)]" />
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-sm text-muted-foreground">{s.by}</p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 flex-none text-foreground/50 group-hover:text-foreground" />
              </a>
            );
          })}
        </div>
      </section>

      <Link href="/ask/" className="group flex items-center justify-between rounded-2xl border bg-card p-6 hover:border-white/15 transition-colors">
        <div>
          <p className="eyebrow text-foreground/60">Want the short version?</p>
          <p className="mt-1 font-display text-xl">Ask my digital twin anything about this timeline</p>
        </div>
        <ArrowRight className="size-5 text-foreground/60 group-hover:text-foreground" />
      </Link>
    </main>
      <CtaFooter />
    </>
  );
}
