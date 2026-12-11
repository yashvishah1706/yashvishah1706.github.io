"use client";
// Repositories from GitHub. Starts from the daily snapshot, then refreshes live when the page opens.
import { SectionHead } from "@/components/kit";
import { SITE, ago, type MiniRepo } from "@/lib/site";
import { normName, useLiveRepos, useNow } from "@/lib/live-github";
import { ArrowUpRight } from "lucide-react";
import { useMemo } from "react";

const LANG: Record<string, string> = {
  Python: "#3572A5", TypeScript: "#3178c6", JavaScript: "#f1e05a", Java: "#b07219", Go: "#00ADD8", "C++": "#f34b7d",
  C: "#555555", "C#": "#178600", Kotlin: "#A97BFF", Rust: "#dea584", HTML: "#e34c26", CSS: "#563d7c", Shell: "#89e051",
  "Jupyter Notebook": "#DA5B0B", Apex: "#1797c0", PHP: "#4F5D95", SCSS: "#c6538c", Hack: "#878787", Vue: "#41b883",
};
const color = (l: string) => LANG[l] || "#64748b";

export default function RecentCode() {
  const live = useLiveRepos();
  const now = useNow();
  const repos: MiniRepo[] = useMemo(() => {
    if (!live) return SITE.moreRepos;
    const used = new Set(SITE.usedRepos.map(normName));
    const hidden = new Set(SITE.hiddenRepos);
    return live.filter((r) => !used.has(normName(r.name)) && !hidden.has(normName(r.name))).slice(0, 12);
  }, [live]);

  return (
    <section className="flex flex-col gap-10">
      <SectionHead
        eyebrow="On GitHub"
        title="Recent code"
        text={`${SITE.repoCount} public repositories, pulled from my GitHub automatically every day.`}
        link={{ href: SITE.profile.links.github, label: "All repositories" }}
      />
      {SITE.langs.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="eyebrow text-foreground/60">Language mix</p>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/5" role="img" aria-label="Language mix across my repositories">
            {SITE.langs.map((l) => (
              <div key={l.name} title={`${l.name} ${l.pct}%`} style={{ width: `${l.pct}%`, background: color(l.name) }} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
            {SITE.langs.map((l) => (
              <span key={l.name} className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: color(l.name) }} />
                {l.name} <span className="tabular-nums">{l.pct}%</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {repos.map((r) => (
          <a key={r.name} href={r.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-2 rounded-2xl border bg-card p-5 hover:border-white/15 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm truncate">{r.name}</span>
              <ArrowUpRight className="size-4 flex-none text-foreground/40 group-hover:text-foreground" />
            </div>
            {r.description && <p className="text-sm leading-relaxed text-muted-foreground line-clamp-2">{r.description}</p>}
            <div className="mt-auto flex items-center gap-4 pt-1 text-xs text-muted-foreground">
              {r.language && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: color(r.language) }} />
                  {r.language}
                </span>
              )}
              {now && <span>updated {ago(r.pushedAt, now)}</span>}
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
