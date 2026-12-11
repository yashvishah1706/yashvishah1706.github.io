"use client";
// When a visitor opens the page, ask GitHub for the latest public repos so new repos and fresh
// "updated" times show up even between daily rebuilds. Fails quietly back to the build-time snapshot.
import { useEffect, useState, useSyncExternalStore } from "react";
import { P, type MiniRepo } from "@/lib/site";

export type LiveRepo = MiniRepo & { homepage: string; topics: string[] };
let cache: Promise<LiveRepo[] | null> | null = null;

function load(): Promise<LiveRepo[] | null> {
  if (!cache) {
    cache = fetch(`https://api.github.com/users/${P.githubUser}/repos?per_page=100&sort=pushed`, {
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((rows) =>
        Array.isArray(rows)
          ? rows
              .filter((r) => !r.fork && !r.archived)
              .map((r) => ({
                name: r.name,
                url: r.html_url,
                description: r.description || "",
                language: r.language || "",
                stars: r.stargazers_count || 0,
                pushedAt: r.pushed_at,
                homepage: r.homepage || "",
                topics: r.topics || [],
              }))
          : null
      )
      .catch(() => null);
  }
  return cache;
}

export const normName = (s = "") => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function useLiveRepos() {
  const [repos, setRepos] = useState<LiveRepo[] | null>(null);
  useEffect(() => {
    let alive = true;
    load().then((r) => alive && setRepos(r));
    return () => {
      alive = false;
    };
  }, []);
  return repos;
}

/** Relative time that only renders on the client, so the static HTML never goes stale. */
const noop = () => () => {};
const loadedAt = typeof window === "undefined" ? 0 : Date.now();
export function useNow(): number | null {
  // null on the server and during hydration, the page-load time on the client.
  return useSyncExternalStore(noop, () => loadedAt, () => null);
}
