import { Icons } from "@/components/icons";
import { Chip } from "@/components/kit";
import type { Card } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** The big lead number: "0" + "duplicate payments" + "across 49,881 ...". Falls back to the plain highlight text. */
export function lead(p: Card) {
  const h = p.highlights[0];
  return { metric: h?.metric ?? "", label: p.leadLabel ?? "", sub: p.leadSub ?? h?.text ?? "" };
}

export default function ProjectCard({ p, n }: { p: Card; n: number }) {
  const L = lead(p);
  const href = `/projects/${p.id}/`;
  return (
    <article className="group flex h-full flex-col rounded-2xl border bg-card transition-colors hover:border-white/15">
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="eyebrow text-foreground/60">{pad2(n)}</span>
          <span className="eyebrow text-[var(--blue)]">{p.categories[0]}</span>
        </div>
        {p.repo && (
          <a href={p.repo.url} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} source code`} className="text-foreground/50 hover:text-foreground">
            <Icons.github className="size-4" />
          </a>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <h3 className="text-2xl font-medium">
          <Link href={href} className="hover:text-white">
            {p.title}
          </Link>
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{p.tagline}</p>
        <div>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-4xl font-medium tabular-nums">{L.metric}</span>
            {L.label && <span className="eyebrow text-[var(--green)]">{L.label}</span>}
          </div>
          <p className="mt-1 text-sm text-foreground/75">{L.sub}</p>
        </div>
        {p.highlights.length > 1 && (
          <ul className="flex flex-col gap-2.5 border-t pt-4 text-sm leading-relaxed text-foreground/80">
            {p.highlights.slice(1).map((h) => (
              <li key={h.text} className="flex gap-3">
                <span className="mt-2 size-1 flex-none rounded-full bg-[var(--blue)]" aria-hidden />
                <span>
                  {h.metric} {h.text}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {p.stack.map((s) => (
            <Chip key={s}>{s}</Chip>
          ))}
        </div>
        <Link href={href} className={cn("eyebrow inline-flex items-center gap-2 text-[var(--blue)] hover:text-white")}>
          Read the case study <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
    </article>
  );
}
