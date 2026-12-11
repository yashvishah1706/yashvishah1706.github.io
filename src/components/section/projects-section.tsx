"use client";
import { useMemo, useState } from "react";
import SectionHeader from "@/components/section-header";
import { Badge } from "@/components/ui/badge";
import { Icons } from "@/components/icons";
import { SITE, ago, type Card } from "@/lib/site";
import { normName, useLiveRepos, useNow } from "@/lib/live-github";
import { cn } from "@/lib/utils";
import { ACCENT, categoryTone } from "@/lib/colors";
import { ArrowUpRight, ChevronDown, Search, Star } from "lucide-react";

const INITIAL = 6; // two full rows of three

function ProjectCard({ p, now }: { p: Card; now: number | null }) {
  const [open, setOpen] = useState(false);
  const lead = p.highlights[0];
  const rest = p.highlights.slice(1);
  const hasCase = !!(p.problem || p.design || p.limits);
  const r = p.repo;
  const t = categoryTone(p.categories[0]);
  return (
    <article className="flex flex-col h-full border rounded-xl p-6 gap-4 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 bg-card">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1 min-w-0">
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${t.text}`}>
            <span className={`size-1.5 rounded-full ${t.dot}`} />
            {p.categories[0]}
          </span>
          <h3 className="font-semibold leading-snug">{p.title}</h3>
        </div>
        {r ? (
          <a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} source code`} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowUpRight className="size-4" />
          </a>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">{p.tagline}</p>
      {lead && (
        <div className={`rounded-lg px-4 py-3 ${t.soft}`}>
          <div className={`text-2xl font-semibold tracking-tight tabular-nums ${t.text}`}>{lead.metric}</div>
          <div className="text-xs text-muted-foreground leading-snug mt-0.5">{lead.text}</div>
        </div>
      )}
      {rest.length > 0 && (
        <ul className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">
          {rest.map((h) => (
            <li key={h.text}>
              <span className={`font-semibold tabular-nums ${t.text}`}>{h.metric}</span> {h.text}
            </li>
          ))}
        </ul>
      )}
      {hasCase && (
        <div>
          <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-xs font-medium hover:underline underline-offset-4" aria-expanded={open}>
            Case study <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
          </button>
          {open && (
            <dl className="mt-2 space-y-2 text-xs text-muted-foreground leading-relaxed">
              {p.problem && (<div><dt className="font-medium text-foreground">Problem</dt><dd>{p.problem}</dd></div>)}
              {p.design && (<div><dt className="font-medium text-foreground">Design</dt><dd>{p.design}</dd></div>)}
              {p.limits && (<div><dt className="font-medium text-foreground">Limits</dt><dd>{p.limits}</dd></div>)}
            </dl>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-1 mt-auto">
        {p.stack.map((t) => (
          <Badge key={t} variant="outline" className="text-[11px] font-medium h-6 px-2">
            {t}
          </Badge>
        ))}
      </div>
      <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
        {r ? (
          <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-foreground hover:underline underline-offset-4">
            <Icons.github className="size-3.5" /> Code
          </a>
        ) : (
          <span>Code on request</span>
        )}
        {r?.homepage && (
          <a href={r.homepage} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground hover:underline underline-offset-4">
            Live ↗
          </a>
        )}
        {r && now && <span>updated {ago(r.pushedAt, now)}</span>}
        {r && r.stars > 0 && (
          <span className="inline-flex items-center gap-0.5">
            <Star className="size-3" /> {r.stars}
          </span>
        )}
        {p.simulated && (
          <span className="ml-auto rounded-md border px-1.5 py-0.5" title="Measured on generated test data, not production traffic">
            test data
          </span>
        )}
      </footer>
    </article>
  );
}

export default function ProjectsSection() {
  const live = useLiveRepos();
  const now = useNow();
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);

  // Merge live GitHub data: a newly pushed repo with a matching name gets its "Code" link right away.
  const cards = useMemo(() => {
    if (!live) return SITE.cards;
    const byName = new Map(live.map((r) => [normName(r.name), r]));
    return SITE.cards.map((c) => {
      const m = byName.get(normName(c.repo?.name || c.id)) || byName.get(normName(c.title));
      return m ? { ...c, repo: { name: m.name, url: m.url, homepage: m.homepage, stars: m.stars, pushedAt: m.pushedAt } } : c;
    });
  }, [live]);

  const filtered = cards.filter((c) => {
    if (cat !== "All" && !c.categories.includes(cat)) return false;
    if (!q.trim()) return true;
    const hay = [c.title, c.tagline, ...c.stack, ...c.categories, ...c.highlights.map((h) => h.text)].join(" ").toLowerCase();
    return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
  });
  const filtering = cat !== "All" || q.trim() !== "";
  const shown = showAll || filtering ? filtered : filtered.slice(0, INITIAL);

  return (
    <div className="flex min-h-0 flex-col gap-y-8">
      <SectionHeader
        pill="Projects"
        title="Systems I've built and measured"
        text="Each one has tests and a measured result. Cards marked “test data” were measured on generated data, not production traffic."
      />
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by tech or topic, like Kafka or agents"
            aria-label="Search projects"
            className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          {["All", ...SITE.categories].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              aria-pressed={cat === c}
              className={cn(
                "h-7 rounded-full border px-3 text-xs font-medium transition-colors",
                cat === c ? `${ACCENT.pill} border-transparent` : "hover:bg-muted"
              )}
            >
              {c !== "All" && <span className={`mr-1.5 inline-block size-1.5 rounded-full align-middle ${cat === c ? "bg-white" : categoryTone(c).dot}`} />}
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <ProjectCard key={p.id} p={p} now={now} />
        ))}
      </div>
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground">No project matches that. Try another word.</p>}
      {!filtering && filtered.length > INITIAL && (
        <button type="button" onClick={() => setShowAll((s) => !s)} className="mx-auto inline-flex h-9 items-center gap-1.5 rounded-lg border px-4 text-sm font-medium hover:bg-muted transition-colors">
          {showAll ? "Show fewer" : `Show all ${filtered.length} projects`}
          <ChevronDown className={cn("size-4 transition-transform", showAll && "rotate-180")} />
        </button>
      )}
    </div>
  );
}
