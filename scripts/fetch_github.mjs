// Pulls your public GitHub repos + languages into data/github.json.
// Runs in GitHub Actions on every push and on a daily schedule.
// Fail-soft: if GitHub can't be reached, the last good snapshot is kept.
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const profile = JSON.parse(await readFile(new URL("data/profile.json", root), "utf8"));
const user = process.env.GH_USER || profile.githubUser;
const outFile = new URL("data/github.json", root);

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": `${user}-portfolio-bot`,
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${path}`);
  return res.json();
}

try {
  const account = await gh(`/users/${user}`);
  const repos = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await gh(`/users/${user}/repos?per_page=100&page=${page}&sort=pushed`);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const visible = repos.filter((r) => !r.fork && !r.archived && !r.private && r.name.toLowerCase() !== `${user}.github.io`);

  // Language bytes per repo (capped to stay well under API limits).
  for (const r of visible.slice(0, 40)) {
    try { r._languages = await gh(`/repos/${user}/${r.name}/languages`); } catch { r._languages = {}; }
  }

  const out = {
    fetchedAt: new Date().toISOString(),
    user: { login: account.login, publicRepos: account.public_repos, followers: account.followers, avatar: account.avatar_url },
    repos: visible.map((r) => ({
      name: r.name,
      url: r.html_url,
      homepage: r.homepage || "",
      description: r.description || "",
      language: r.language || "",
      languages: r._languages || {},
      topics: r.topics || [],
      stars: r.stargazers_count,
      forks: r.forks_count,
      pushedAt: r.pushed_at,
      createdAt: r.created_at,
    })),
  };
  await writeFile(outFile, JSON.stringify(out, null, 2) + "\n");
  console.log(`github.json: ${out.repos.length} repos for ${user}`);
} catch (err) {
  console.warn(`GitHub sync skipped (${err.message}); keeping previous snapshot.`);
  try { await readFile(outFile, "utf8"); }
  catch { await writeFile(outFile, JSON.stringify({ fetchedAt: null, user: null, repos: [] }, null, 2) + "\n"); }
}
