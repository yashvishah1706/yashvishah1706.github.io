"use client";
import SectionHeader from "@/components/section-header";
import { SITE, ago, type MiniRepo } from "@/lib/site";
import { normName, useLiveRepos, useNow } from "@/lib/live-github";
import { ArrowUpRight, Star } from "lucide-react";
import { useMemo } from "react";
import { langColor } from "@/lib/colors";

export default function GithubSection() {
  const live = useLiveRepos();
  const now = useNow();

  const repos: MiniRepo[] = useMemo(() => {
    if (!live) return SITE.moreRepos;
    const used = new Set(SITE.usedRepos.map(normName));
    const hidden = new Set(SITE.hiddenRepos);
    return live.filter((r) => !used.has(normName(r.name)) && !hidden.has(normName(r.name))).slice(0, 12);
  }, [live]);

  return (
    <div className="flex min-h-0 flex-col gap-y-8">
      <SectionHeader pill="On GitHub" title="Recent code" text={`Pulled from my GitHub automatically. ${SITE.repoCount} public repositories.`} />
      {SITE.langs.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label="Language mix across my repositories">
            {SITE.langs.map((l) => (
              <div key={l.name} style={{ width: `${l.pct}%`, background: langColor(l.name) }} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {SITE.langs.map((l) => (
              <span key={l.name} className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: langColor(l.name) }} />
                {l.name} <span className="tabular-nums">{l.pct}%</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {repos.map((r) => (
          <a key={r.name} href={r.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-1.5 rounded-xl border p-4 hover:ring-2 hover:ring-muted transition-all">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-medium truncate">{r.name}</span>
              <ArrowUpRight className="size-4 flex-none text-muted-foreground group-hover:text-foreground transition-colors" />
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{r.description || "No description yet"}</p>
            <div className="mt-auto flex items-center gap-3 text-[11px] text-muted-foreground">
              {r.language && (
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-full" style={{ background: langColor(r.language) }} />
                  {r.language}
                </span>
              )}
              {r.stars > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <Star className="size-3" /> {r.stars}
                </span>
              )}
              {now && <span>{ago(r.pushedAt, now)}</span>}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
