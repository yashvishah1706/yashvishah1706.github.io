// Quality gate run in CI before deploying. Fails the build on broken data;
// warns (does not fail) on dead external links so a flaky site can't block a deploy.
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const profile = JSON.parse(await readFile(new URL("data/profile.json", root), "utf8"));
const projects = JSON.parse(await readFile(new URL("data/projects.json", root), "utf8"));
const twin = JSON.parse(await readFile(new URL("data/twin.json", root), "utf8"));
const html = await readFile(new URL("dist/index.html", root), "utf8");
const errors = [];

for (const k of ["name", "githubUser", "siteUrl", "headline", "pitch"]) if (!profile[k]) errors.push(`profile.${k} is missing`);
const ids = new Set();
for (const p of projects) {
  if (ids.has(p.id)) errors.push(`duplicate project id ${p.id}`);
  ids.add(p.id);
  for (const k of ["id", "title", "tagline", "categories", "stack", "highlights"]) if (p[k] === undefined) errors.push(`${p.id || "?"}: missing ${k}`);
  if (p.highlights?.length !== 3) errors.push(`${p.id}: needs exactly 3 highlights (has ${p.highlights?.length})`);
  if ((p.highlights || []).filter((h) => /\d/.test(h.metric + h.text)).length < 2) errors.push(`${p.id}: at least 2 of 3 highlights need a number`);
}
if (/—/.test(JSON.stringify(profile) + JSON.stringify(projects))) errors.push("em-dash found in data files; use a colon or comma instead");
const tids = new Set();
for (const i of twin.intents || []) {
  if (tids.has(i.id)) errors.push(`duplicate twin intent ${i.id}`);
  tids.add(i.id);
  if (!i.q || !i.text || !(i.keys || []).length) errors.push(`twin intent ${i.id} needs q, text and keys`);
  if (/h-?1b|visa|sponsor|salary|\$\d/i.test(i.text + (i.textNoResume || ""))) errors.push(`twin intent ${i.id} answer mentions private job-search details; keep those out of public answers`);
}
if (!html.includes(profile.name)) errors.push("built page is missing the name");

const links = [...new Set([...html.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")))];
let dead = 0;
if (process.env.CHECK_LINKS !== "0") {
  await Promise.all(links.map(async (url) => {
    try {
      const res = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(10000), headers: { "User-Agent": "Mozilla/5.0 portfolio-link-check" } });
      if (res.status >= 400 && ![401, 403, 429, 999].includes(res.status)) { dead++; console.warn(`::warning::Link returned ${res.status}: ${url}`); }
    } catch (e) { console.warn(`::warning::Link unreachable: ${url} (${e.message})`); }
  }));
}

if (errors.length) { errors.forEach((e) => console.error(`::error::${e}`)); process.exit(1); }
console.log(`Checks passed: ${projects.length} projects, ${links.length} external links, ${dead} dead.`);
