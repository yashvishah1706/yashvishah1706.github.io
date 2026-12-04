// Builds the static site into dist/ from data/*.json (+ public/ assets).
// No dependencies: just `node scripts/build.mjs`.
import { readFile, writeFile, mkdir, readdir, copyFile, rm, stat } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const dist = new URL("dist/", root);
const read = async (p, fallback) => {
  try { return JSON.parse(await readFile(new URL(p, root), "utf8")); }
  catch (e) { if (fallback !== undefined) return fallback; throw e; }
};

const profile = await read("data/profile.json");
const projects = await read("data/projects.json");
const github = await read("data/github.json", { fetchedAt: null, user: null, repos: [] });

const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s = "") => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const ext = (url) => /^https?:/.test(url) ? ' target="_blank" rel="noopener"' : "";

// ---------- public/ assets ----------
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
const publicFiles = [];
try {
  for (const f of await readdir(new URL("public/", root))) {
    if (f.startsWith(".")) continue;
    await copyFile(new URL(`public/${f}`, root), new URL(f, dist));
    publicFiles.push(f);
  }
} catch { /* no public dir */ }
const hasResume = publicFiles.includes(profile.links.resume);

// ---------- match curated projects to real repos ----------
const repoByName = new Map(github.repos.map((r) => [norm(r.name), r]));
const used = new Set();
const cards = projects.map((p) => {
  const repo = repoByName.get(norm(p.repo || p.id)) || repoByName.get(norm(p.title));
  if (repo) used.add(repo.name);
  return { ...p, repoData: repo || null };
});
// Any repo tagged with the "portfolio" topic becomes a project card automatically.
for (const r of github.repos) {
  if (used.has(r.name) || !r.topics.includes("portfolio")) continue;
  used.add(r.name);
  cards.push({
    id: r.name, title: r.name.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    tagline: r.description, categories: ["From GitHub"], stack: Object.keys(r.languages).slice(0, 5),
    simulated: false, featured: false, highlights: [], repoData: r, auto: true,
  });
}
cards.sort((a, b) => (b.featured - a.featured));
const hidden = new Set((profile.hideRepos || []).map(norm));
const moreRepos = github.repos.filter((r) => !used.has(r.name) && !hidden.has(norm(r.name))).slice(0, 12);
const categories = [...new Set(cards.flatMap((c) => c.categories))];

// Language mix across all repos (bytes).
const ignoreLang = new Set(profile.ignoreLanguages || []);
const langTotals = {};
for (const r of github.repos) for (const [l, b] of Object.entries(r.languages || {})) if (!ignoreLang.has(l)) langTotals[l] = (langTotals[l] || 0) + b;
const langSum = Object.values(langTotals).reduce((a, b) => a + b, 0);
const langs = Object.entries(langTotals).sort((a, b) => b[1] - a[1]).slice(0, 8);

// ---------- lab payload (terminal + case studies) ----------
const labPayload = {
  name: profile.name, headline: profile.headline, status: profile.status || "",
  github: profile.links.github, linkedin: profile.links.linkedin, resume: profile.links.resume, email: profile.email || "",
  skills: profile.skills,
  projects: projects.map((p) => ({ id: p.id, title: p.title, tagline: p.tagline, categories: p.categories, stack: p.stack, simulated: !!p.simulated,
    problem: p.problem || "", design: p.design || "", limits: p.limits || "", highlights: p.highlights,
    url: (p.repoData && p.repoData.url) || "" })),
};

// ---------- render ----------
const projectCard = (p) => {
  const r = p.repoData;
  const search = [p.title, p.tagline, ...p.stack, ...p.categories].join(" ").toLowerCase();
  const lead = p.highlights[0];
  return `
  <article class="pcard${p.featured ? " featured" : ""}" data-cats="${esc(p.categories.join("|"))}" data-search="${esc(search)}" data-tilt>
    <div class="glare"></div>
    <div class="pc-top">
      <span class="pc-cat">${esc(p.categories[0])}</span>
      ${p.simulated ? '<span class="badge" title="Measured on generated test data, not production traffic">synthetic data</span>' : '<span class="badge real">real users / measured</span>'}
    </div>
    <h3>${esc(p.title)}</h3>
    <p class="tagline">${esc(p.tagline)}</p>
    ${lead ? `<div class="lead"><b>${esc(lead.metric)}</b><span>${esc(lead.text)}</span></div>` : ""}
    ${p.highlights.length > 1 ? `<ul class="metrics">${p.highlights.slice(1).map((h) => `<li><b>${esc(h.metric)}</b> ${esc(h.text)}</li>`).join("")}</ul>` : ""}
    <ul class="stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
    <footer>
      <button class="link cs-btn" type="button" data-cs="${esc(p.id)}">Case study</button>
      ${r ? `<a class="link" href="${esc(r.url)}" target="_blank" rel="noopener">View code ↗</a>` : '<span class="muted">Code on request</span>'}
      ${r && r.homepage ? `<a class="link" href="${esc(r.homepage)}" target="_blank" rel="noopener">Live ↗</a>` : ""}
      ${r ? `<span class="muted when" data-pushed="${esc(r.pushedAt)}">updated ${esc(r.pushedAt.slice(0, 10))}</span>` : ""}
      ${r && r.stars ? `<span class="muted">★ ${r.stars}</span>` : ""}
    </footer>
  </article>`;
};

const repoTile = (r) => `
  <a class="repo" href="${esc(r.url)}" target="_blank" rel="noopener" data-repo="${esc(r.name)}" data-tilt>
    <strong>${esc(r.name)}</strong>
    <span>${esc(r.description || "No description yet")}</span>
    <small>${esc(r.language || "")}${r.stars ? ` · ★ ${r.stars}` : ""} · <span class="when" data-pushed="${esc(r.pushedAt)}">${esc(r.pushedAt.slice(0, 10))}</span></small>
  </a>`;

const timeline = (profile.timeline || []).map((t, i) => {
  const exp = typeof t.exp === "number" ? profile.experience[t.exp] : null;
  return `
  <li class="tl-item ${i % 2 ? "right" : "left"}">
    <span class="tl-year" aria-hidden="true">${esc(t.year)}</span>
    <span class="tl-dot"></span>
    <div class="tl-card" data-tilt>
      <div class="tl-meta"><span class="tl-tag">${esc(t.tag)}</span><span>${esc(t.date)}</span></div>
      <h3>${esc(t.title)}</h3>
      <p class="tl-org">${esc(t.org)}</p>
      ${t.text ? `<p>${esc(t.text)}</p>` : ""}
      ${exp ? `<ul>${exp.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
    </div>
  </li>`;
}).join("");

const allStack = [...new Set([...Object.values(profile.skills).flat()])];
const netLabels = ["Go", "Python", "Kafka", "LangGraph", "C++", "PostgreSQL", "Redis", "gRPC", "Kubernetes", "FastAPI", "MCP", "Java", "Rust", "AWS", "Spark", "TypeScript"];
const [first, ...restName] = profile.name.toUpperCase().split(" ");
const last = restName.join(" ");

// ---------- digital twin knowledge base ----------
const twin = await read("data/twin.json", { intents: [] });
const tw = Object.fromEntries((twin.intents || []).map((i) => [i.id, i]));
const lnk = {
  linkedin: { label: "LinkedIn", url: profile.links.linkedin },
  github: { label: "GitHub", url: profile.links.github },
  email: profile.email ? { label: "Email", url: "mailto:" + profile.email } : null,
  resume: hasResume ? { label: "Download resume", url: profile.links.resume } : null,
};
const bullets = (arr) => arr.map((x) => "• " + x).join("\n");
const leadOf = (p) => (p.highlights[0] ? `${p.highlights[0].metric} ${p.highlights[0].text}` : p.tagline);
const norm2 = (x) => x.toLowerCase().replace(/[^a-z0-9+# ]+/g, " ").replace(/ +/g, " ").trim();
const askAbout = (c) => "Tell me about " + c.title;
const kb = [];
const addTw = (id, over = {}) => {
  const t = tw[id]; if (!t) return;
  kb.push({ id, q: t.q, keys: t.keys || [], text: t.text, follow: t.follow || [], links: (t.links || []).map((k) => lnk[k]).filter(Boolean), ...over });
};
const topCards = cards.filter((c) => c.featured).slice(0, 6);

addTw("about");
kb.push({ id: "experience", q: "Where have you worked?", keys: ["experience", "work experience", "work", "worked", "job", "jobs", "career", "employment", "employer", "company", "companies", "internship"],
  text: profile.experience.map((j) => `${j.role}, ${j.org} (${j.dates}): ${j.points[0]}`).join("\n\n") + "\n\nAsk me about either one for the full detail.",
  follow: profile.experience.map((j) => "Tell me about " + j.org), links: [] });
const jobKeys = { "Rigel Infotech": ["erp", "billing", "inventory", "industry"], "Stevens AIML Lab": ["research", "research assistant", "ml pipelines", "pipelines"] };
for (const j of profile.experience) {
  kb.push({ id: "job:" + j.org, q: "Tell me about " + j.org, keys: [...j.org.toLowerCase().split(" "), ...(jobKeys[j.org] || [])],
    text: `${j.role}, ${j.org} (${j.dates}).\n` + bullets(j.points), follow: ["What are your skills?", "What projects are you most proud of?", "Where did you study?"], links: [] });
}
kb.push({ id: "education", q: "Where did you study?", keys: ["education", "degree", "school", "university", "gpa", "study", "studied", "masters", "master", "bachelor", "college", "graduate", "graduated", "stevens", "mumbai"],
  text: bullets(profile.education.map((e) => `${e.degree}, ${e.school} (${e.dates}), ${e.detail}`)), follow: ["Where have you worked?", "What are your skills?", "What certifications do you have?"], links: [] });
kb.push({ id: "skills", q: "What are your skills?", keys: ["skill", "skills", "stack", "technologies", "technology", "tools", "toolbox", "languages", "tech"],
  text: Object.entries(profile.skills).map(([k, v]) => `${k}: ${v.join(", ")}`).join("\n"), follow: ["What projects are you most proud of?", "Do you know Go?", "Where have you worked?"], links: [] });
kb.push({ id: "projects", q: "What projects are you most proud of?", keys: ["project", "projects", "proud", "portfolio", "showcase", "best", "work"],
  text: "A few I'm proud of:\n" + bullets(topCards.map((c) => `${c.title}: ${leadOf(c)}`)) + "\n\nProjects marked \"synthetic data\" were measured on generated test data, not production traffic.",
  follow: topCards.slice(0, 3).map(askAbout), links: [] });
const catKeys = twin.categoryKeys || {};
for (const c of categories) {
  const inCat = cards.filter((p) => p.categories.includes(c)).slice(0, 5);
  kb.push({ id: "cat:" + c, q: "What's your " + c + " experience?", keys: catKeys[c] || [c.toLowerCase()],
    text: "My " + c + " work:\n" + bullets(inCat.map((p) => `${p.title}: ${leadOf(p)}`)) + "\n\nAsk me about any of them for the full picture.",
    follow: inCat.slice(0, 3).map(askAbout), links: [] });
}
kb.push({ id: "recognition", q: "Any awards or hackathons?", keys: ["hackathon", "hackathons", "orchestrate", "award", "awards", "recognition", "rank", "ranked", "won", "win", "achievement", "achievements", "hackerrank", "competition", "baps", "speaker", "speaking"],
  text: bullets(profile.achievements.map((a) => `${a.title}: ${a.text}`)), follow: ["Do you contribute to open source?", "What projects are you most proud of?"], links: [] });
kb.push({ id: "opensource", q: "Do you contribute to open source?", keys: ["open source", "opensource", "oss", "contribute", "contribution", "contributions", "onnx", "saayam", "volunteer"],
  text: bullets(profile.openSource.map((o) => `${o.name}: ${o.text}`)), follow: ["Any awards or hackathons?", "What are your skills?"], links: profile.openSource.map((o) => ({ label: o.name, url: o.url })) });
kb.push({ id: "certs", q: "What certifications do you have?", keys: ["certification", "certifications", "certified", "certificate", "certificates", "cert", "certs", "aws certified"],
  text: bullets(profile.certifications.map((c) => c.name)) + "\n\nEach one links to its verification on the page.", follow: ["Where did you study?", "What are your skills?"], links: [] });
addTw("looking");
addTw("availability");
addTw("logistics");
addTw("contact", { text: tw.contact ? tw.contact.text + (profile.email ? " You can also email me at " + profile.email + "." : "") : "" });
addTw("resume", hasResume ? {} : { text: (tw.resume || {}).textNoResume });
addTw("location");
addTw("site");
addTw("synthetic");
const GENERIC = new Set(["platform", "engine", "system", "layer", "ai", "ml", "the", "and", "of", "a", "code", "analysis", "dev", "multi", "agent", "field", "capture", "market", "evaluation", "serving", "payments", "ledger"]);
for (const c of cards) {
  const words = norm2(c.title).split(" ");
  const phrases = new Set([norm2(c.title), c.id.replace(/-/g, " "), c.id]);
  if (words.length >= 3) phrases.add(words.slice(0, 2).join(" "));
  const lines = [`${c.title}: ${c.tagline}.`, "", ...c.highlights.map((h) => `• ${h.metric} ${h.text}`), "", "Built with " + c.stack.join(", ") + "."];
  if (c.simulated) lines.push("The numbers come from runs on generated test data, not production traffic.");
  kb.push({ id: "p:" + c.id, q: askAbout(c), keys: [...new Set([...words.filter((w) => w.length > 5 && !GENERIC.has(w)), c.id])], phrases: [...phrases],
    text: lines.join("\n"), follow: ["What projects are you most proud of?", "Why does it say synthetic data?", "How can I reach you?"],
    links: c.repoData ? [{ label: "View code", url: c.repoData.url }] : [] });
}
// Technology answers ("Do you know Kafka?")
const techMap = new Map();
for (const v of Object.values(profile.skills)) for (const t of v) techMap.set(t.toLowerCase(), t);
for (const c of cards) for (const t of c.stack) if (!techMap.has(t.toLowerCase())) techMap.set(t.toLowerCase(), t);
const wordHas = (hay, n) => new RegExp("(^|[^a-z0-9+#])" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^a-z0-9+#])").test(hay);
const techs = [...techMap.values()].map((name) => {
  const group = (Object.entries(profile.skills).find(([, v]) => v.includes(name)) || [])[0] || "";
  const needles = [name, ...((twin.projectAliases || {})[name] || [])].map((x) => x.toLowerCase());
  const using = cards.filter((c) => { const hay = [c.title, c.tagline, ...c.stack, ...c.highlights.map((h) => h.text)].join(" ").toLowerCase(); return needles.some((n) => wordHas(hay, n)); });
  const note = ((twin.techNotes || {})[name]) || "";
  let text;
  if (using.length) {
    text = `Yes. ${name} shows up in ${using.length} of my projects:\n` + bullets(using.slice(0, 3).map((c) => `${c.title}: ${leadOf(c)}`));
    if (using.some((c) => c.simulated)) text += "\n\nProjects marked \"synthetic data\" were measured on generated test data.";
  } else {
    text = `${name} is part of my ${group || "toolbox"}, but none of my showcase projects centers on it, so ask me directly for specifics.`;
  }
  if (note) text += "\n\n" + note;
  return { name, names: [name.toLowerCase(), ...((twin.queryAliases || {})[name] || []).map((x) => x.toLowerCase())], text,
    links: using.filter((c) => c.repoData).slice(0, 2).map((c) => ({ label: c.title + " code", url: c.repoData.url })), follow: using.slice(0, 2).map(askAbout) };
}).sort((a, b) => b.name.length - a.name.length);
const twinPayload = { intro: twin.intro, starters: twin.starters, pills: twin.pills, kb, techs, linkedin: lnk.linkedin };

const builtAt = new Date();
const jsonLd = {
  "@context": "https://schema.org", "@type": "Person", name: profile.name, jobTitle: profile.headline,
  url: profile.siteUrl, sameAs: [profile.links.github, profile.links.linkedin],
  alumniOf: profile.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
  knowsAbout: allStack,
};
const description = `${profile.name}: ${profile.headline}. ${profile.pitch.split(".")[0]}.`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(profile.name)} · ${esc(profile.headline)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#06060b">
<meta property="og:title" content="${esc(profile.name)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(profile.siteUrl)}">
<link rel="canonical" href="${esc(profile.siteUrl)}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='%2322d3ee'/><stop offset='1' stop-color='%23a78bfa'/></linearGradient></defs><rect width='32' height='32' rx='9' fill='url(%23g)'/><text x='16' y='21.5' font-size='13' text-anchor='middle' fill='%2306060b' font-family='Arial' font-weight='900'>YS</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;900&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
/* VOICE: confident, engineered, premium.  IDEA: a live distributed system you can fly through.
   PICTURE: a rotating 3D node network with data packets.  COLOUR: night ink, cyan signal, violet depth, coral heat.
   TYPE: Unbounded display, Manrope body, JetBrains Mono for numbers.  LAYOUT: cinematic hero, 3D timeline spine, tilt cards, bento. */
:root{color-scheme:dark;--bg:#06060b;--bg2:#0c0c16;--ink:#f3f1fa;--soft:#a3a0b8;--dim:#6f6c85;--line:rgba(255,255,255,.08);--glass:rgba(255,255,255,.04);--cyan:#22d3ee;--violet:#a78bfa;--coral:#ff7a6b;--grad:linear-gradient(100deg,#22d3ee 0%,#a78bfa 50%,#ff7a6b 100%);--display:"Unbounded",ui-sans-serif,system-ui,sans-serif;--sans:"Manrope",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;--mono:"JetBrains Mono",ui-monospace,Menlo,monospace}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
html{scroll-behavior:smooth;scroll-padding-top:80px;overflow-x:clip}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 var(--sans);-webkit-font-smoothing:antialiased;overflow-x:clip}
a{color:inherit}::selection{background:var(--violet);color:#06060b}
.aurora{position:fixed;inset:-20vmax;z-index:-2;pointer-events:none;background:radial-gradient(40vmax 30vmax at 15% 10%,rgba(34,211,238,.16),transparent 60%),radial-gradient(45vmax 35vmax at 85% 20%,rgba(167,139,250,.18),transparent 60%),radial-gradient(40vmax 30vmax at 60% 95%,rgba(255,122,107,.10),transparent 60%);animation:drift 24s ease-in-out infinite alternate}
@keyframes drift{to{transform:translate3d(3vmax,-2vmax,0) rotate(6deg)}}
.grid-floor{position:fixed;inset:auto 0 0 0;height:55vh;z-index:-1;pointer-events:none;background-image:linear-gradient(rgba(167,139,250,.10) 1px,transparent 1px),linear-gradient(90deg,rgba(167,139,250,.10) 1px,transparent 1px);background-size:60px 60px;transform:perspective(600px) rotateX(62deg);transform-origin:bottom;mask-image:linear-gradient(transparent,#000 70%);opacity:.5}
.wrap{max-width:1200px;margin:0 auto;padding:0 max(4vw,18px)}
.progress{position:fixed;top:0;left:0;height:3px;width:100%;transform-origin:0 50%;transform:scaleX(0);background:var(--grad);z-index:30}
nav{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:20;width:min(1160px,calc(100% - 24px));display:flex;align-items:center;gap:20px;padding:10px 12px 10px 20px;border-radius:16px;background:rgba(12,12,22,.55);backdrop-filter:blur(16px) saturate(140%);border:1px solid var(--line)}
.mark{font:900 15px var(--display);letter-spacing:.08em;text-decoration:none;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;white-space:nowrap}
nav ul{display:flex;gap:4px;list-style:none;margin:0 0 0 auto;padding:0;font-size:14px;font-weight:600}
nav ul a{text-decoration:none;color:var(--soft);padding:8px 12px;border-radius:10px}nav ul a:hover{color:var(--ink);background:var(--glass)}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 20px;border-radius:12px;border:1px solid var(--line);text-decoration:none;font:700 15px var(--sans);background:var(--glass);color:var(--ink);cursor:pointer;transition:transform .2s,box-shadow .2s,border-color .2s}
.btn:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.25)}
.btn:focus-visible,.chip:focus-visible,.search:focus-visible,a:focus-visible{outline:2px solid var(--cyan);outline-offset:3px}
.btn.primary{background:var(--grad);color:#06060b;border:0;box-shadow:0 10px 40px -10px rgba(167,139,250,.7)}
.btn.primary:hover{box-shadow:0 16px 50px -8px rgba(34,211,238,.6)}
.btn.sm{min-height:38px;padding:0 14px;font-size:14px}

/* HERO */
.hero{position:relative;min-height:100svh;display:grid;align-items:center;padding:120px 0 60px}
#net{position:absolute;inset:0;width:100%;height:100%;z-index:0}
.hero:after{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(90deg,rgba(6,6,11,.92) 0%,rgba(6,6,11,.6) 40%,rgba(6,6,11,0) 62%)}
@media (max-width:900px){.hero:after{background:linear-gradient(180deg,rgba(6,6,11,0) 0%,rgba(6,6,11,.75) 38%,rgba(6,6,11,.9) 100%)}}
.hero-inner{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:40px;align-items:center}
.hero-3d{transform:perspective(1400px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transform-style:preserve-3d;transition:transform .15s ease-out}
.status{display:inline-flex;align-items:center;gap:10px;font:600 13px var(--sans);color:var(--soft);border:1px solid var(--line);background:rgba(6,6,11,.6);backdrop-filter:blur(8px);border-radius:99px;padding:7px 14px}
.status i{width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 0 4px rgba(52,211,153,.18),0 0 14px #34d399;animation:pulse 2s infinite}
@keyframes pulse{50%{box-shadow:0 0 0 8px rgba(52,211,153,0),0 0 14px #34d399}}
.name{font:900 clamp(48px,8.6vw,150px)/.9 var(--display);letter-spacing:-.02em;margin:26px 0 18px;transform:translateZ(60px)}
.name .w{position:relative;display:block;width:max-content;max-width:100%}
.name .front{position:relative;z-index:1;display:block;background:linear-gradient(180deg,#fff 30%,#cfc9f0 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.name .w.two .front{background:var(--grad);-webkit-background-clip:text;background-clip:text;background-size:200% 100%;animation:sheen 8s linear infinite}
@keyframes sheen{to{background-position:200% 0}}
.name .back{position:absolute;inset:0;z-index:0;display:block;color:#1a1533;text-shadow:1px 1px 0 #1d1838,2px 2px 0 #201a3e,3px 3px 0 #231c45,4px 4px 0 #271f4c,5px 5px 0 #2a2153,6px 6px 0 #2d235a,7px 7px 0 #312562,8px 8px 0 #342769,10px 14px 28px rgba(0,0,0,.7),0 0 60px rgba(167,139,250,.25)}
.roles{font:700 clamp(18px,2.2vw,24px) var(--sans);color:var(--soft);display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;transform:translateZ(40px)}
.roller{display:inline-grid;perspective:600px;color:var(--cyan)}
.roller b{grid-area:1/1;transition:transform .6s cubic-bezier(.2,.8,.2,1),opacity .45s;transform:translateY(70%) rotateX(-80deg);opacity:0;white-space:nowrap;backface-visibility:hidden}
.roller b.on{transform:none;opacity:1}.roller b.out{transform:translateY(-70%) rotateX(80deg);opacity:0}
.pitch{font-size:clamp(16px,1.4vw,18px);color:var(--soft);max-width:58ch;margin:18px 0 30px;transform:translateZ(30px)}
.cta{display:flex;flex-wrap:wrap;gap:12px;transform:translateZ(50px)}
.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;perspective:1000px}
.stat{position:relative;padding:22px;border-radius:20px;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.015));border:1px solid var(--line);backdrop-filter:blur(14px);transform-style:preserve-3d;box-shadow:0 30px 60px -30px rgba(0,0,0,.8);animation:float 7s ease-in-out infinite}
.stat:nth-child(2){animation-delay:-1.7s}.stat:nth-child(3){animation-delay:-3.4s}.stat:nth-child(4){animation-delay:-5.1s}
@keyframes float{50%{transform:translateY(-10px) rotateX(4deg)}}
.stat b{display:block;font:700 clamp(30px,3.4vw,44px)/1 var(--mono);letter-spacing:-.04em;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;transform:translateZ(30px)}
.stat span{display:block;margin-top:10px;font-size:13px;color:var(--soft);line-height:1.4}
.scroll-cue{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);z-index:1;font-size:12px;color:var(--dim);display:flex;flex-direction:column;align-items:center;gap:8px;text-decoration:none}
.scroll-cue i{width:22px;height:34px;border:2px solid var(--dim);border-radius:12px;position:relative}
.scroll-cue i:after{content:"";position:absolute;left:50%;top:6px;width:4px;height:8px;border-radius:2px;background:var(--cyan);transform:translateX(-50%);animation:wheel 1.6s infinite}
@keyframes wheel{to{transform:translate(-50%,10px);opacity:0}}

/* MARQUEE */
.marquee{border-block:1px solid var(--line);background:rgba(12,12,22,.6);overflow:hidden;padding:18px 0;transform:rotate(-1.5deg);margin:20px -2vw}
.track{display:flex;gap:42px;width:max-content;animation:marq 40s linear infinite;font:700 18px var(--display);color:var(--dim);text-transform:uppercase;letter-spacing:.04em}
.track span:nth-child(3n){color:var(--ink)}.track span:nth-child(3n+1):before{content:"◆";color:var(--violet);margin-right:42px;font-size:12px;vertical-align:middle}
@keyframes marq{to{transform:translateX(-50%)}}

/* SECTIONS */
section{padding:clamp(70px,10vw,130px) 0}
.kicker{display:inline-block;font:700 13px var(--sans);color:var(--cyan);margin-bottom:14px;padding:5px 12px;border-radius:99px;background:rgba(34,211,238,.08);border:1px solid rgba(34,211,238,.25)}
h2{font:700 clamp(32px,5vw,58px)/1.05 var(--display);letter-spacing:-.03em;margin:0 0 16px;text-wrap:balance}
h2 em{font-style:normal;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:var(--soft);max-width:60ch;margin:0 0 48px;font-size:17px}

/* TIMELINE */
.tl{position:relative;list-style:none;margin:0;padding:20px 0;perspective:1400px}
.tl:before,.tl:after{content:"";position:absolute;left:50%;top:0;width:2px;height:100%;transform:translateX(-50%);background:var(--line)}
.tl:after{background:linear-gradient(var(--cyan),var(--violet),var(--coral));height:var(--p,0%);box-shadow:0 0 18px rgba(34,211,238,.6);transition:height .1s linear}
.tl-item{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:80px;margin:0 0 56px}
.tl-item.left .tl-card{grid-column:1}.tl-item.right .tl-card{grid-column:2}
.tl-year{position:absolute;top:50%;transform:translateY(-50%);font:900 clamp(60px,9vw,120px)/1 var(--display);color:transparent;-webkit-text-stroke:1px rgba(167,139,250,.28);letter-spacing:-.04em;pointer-events:none;transition:color .6s,-webkit-text-stroke-color .6s}
.tl-item.left .tl-year{left:calc(50% + 48px)}.tl-item.right .tl-year{right:calc(50% + 48px)}
.tl-item.in .tl-year{-webkit-text-stroke-color:rgba(34,211,238,.55);color:rgba(34,211,238,.05)}
.tl-dot{position:absolute;left:50%;top:50%;width:18px;height:18px;border-radius:50%;transform:translate(-50%,-50%) scale(.6);background:var(--bg);border:2px solid var(--dim);transition:all .5s;z-index:2}
.tl-item.in .tl-dot{transform:translate(-50%,-50%) scale(1);border-color:var(--cyan);background:var(--cyan);box-shadow:0 0 0 6px rgba(34,211,238,.15),0 0 24px var(--cyan)}
.tl-card{position:relative;padding:26px 28px;border-radius:22px;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.015));border:1px solid var(--line);backdrop-filter:blur(12px);box-shadow:0 40px 80px -40px rgba(0,0,0,.9);opacity:0;transition:opacity .8s,transform .9s cubic-bezier(.2,.8,.2,1);transform-style:preserve-3d}
.tl-item.left .tl-card{transform:rotateY(38deg) translateX(-80px) translateZ(-120px)}
.tl-item.right .tl-card{transform:rotateY(-38deg) translateX(80px) translateZ(-120px)}
.tl-item.in .tl-card{opacity:1;transform:none}
.tl-card h3{font:700 21px/1.25 var(--display);margin:10px 0 4px;letter-spacing:-.01em}
.tl-org{color:var(--cyan);font-weight:700;margin:0 0 8px}
.tl-card p{margin:0;color:var(--soft)}.tl-card ul{margin:10px 0 0;padding-left:18px;color:var(--soft);font-size:15px}.tl-card li{margin:5px 0}
.tl-meta{display:flex;justify-content:space-between;gap:10px;font:500 13px var(--mono);color:var(--dim)}
.tl-tag{color:var(--violet);font-family:var(--sans);font-weight:700}

/* PROJECTS */
.tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:28px}
.chip{min-height:40px;border:1px solid var(--line);background:var(--glass);color:var(--soft);border-radius:99px;padding:0 16px;font:600 14px var(--sans);cursor:pointer;transition:all .2s}
.chip:hover{color:var(--ink)}.chip[aria-pressed=true]{background:var(--ink);color:#06060b;border-color:var(--ink)}
.search{margin-left:auto;min-height:44px;border:1px solid var(--line);background:var(--glass);color:var(--ink);border-radius:12px;padding:0 16px;font:16px var(--sans);width:min(280px,100%)}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr));gap:20px;perspective:1600px}
.pcard{position:relative;padding:26px;border-radius:24px;background:linear-gradient(165deg,#14142a 0%,#0c0c17 100%);border:1px solid var(--line);display:flex;flex-direction:column;gap:12px;transform-style:preserve-3d;transform:rotateX(var(--rx,0)) rotateY(var(--ry,0));transition:transform .25s ease-out,border-color .3s,box-shadow .3s;overflow:hidden;box-shadow:0 30px 60px -35px rgba(0,0,0,.9)}
.pcard:before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;background:var(--grad);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;opacity:0;transition:opacity .3s;pointer-events:none}
.pcard:hover:before{opacity:1}.pcard:hover{box-shadow:0 40px 80px -30px rgba(167,139,250,.35)}
.pcard>*{transform:translateZ(0);transition:transform .25s}.pcard:hover h3,.pcard:hover .lead{transform:translateZ(40px)}.pcard:hover .stack{transform:translateZ(20px)}
.glare{position:absolute;inset:0;pointer-events:none;background:radial-gradient(400px circle at var(--gx,50%) var(--gy,0%),rgba(255,255,255,.12),transparent 45%);opacity:0;transition:opacity .3s}
.pcard:hover .glare{opacity:1}
.pc-top{display:flex;justify-content:space-between;gap:10px;align-items:center}
.pc-cat{font:700 12px var(--sans);color:var(--violet)}
.badge{font:500 11px var(--mono);border:1px dashed rgba(255,255,255,.22);color:var(--dim);border-radius:6px;padding:2px 7px;white-space:nowrap}
.badge.real{border-style:solid;border-color:rgba(52,211,153,.4);color:#34d399}
.pcard h3{font:700 22px/1.2 var(--display);margin:4px 0 0;letter-spacing:-.015em}
.tagline{margin:0;color:var(--soft);font-size:15px}
.lead{padding:14px 16px;border-radius:14px;background:rgba(34,211,238,.06);border:1px solid rgba(34,211,238,.15)}
.lead b{display:block;font:700 30px/1.1 var(--mono);letter-spacing:-.03em;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.lead span{font-size:14px;color:var(--soft);line-height:1.45;display:block;margin-top:4px}
.metrics{list-style:none;margin:0;padding:0;display:grid;gap:8px;font-size:14px;color:var(--soft);line-height:1.45}
.metrics b{font:700 14px var(--mono);color:var(--ink)}
.stack{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:auto 0 0;padding:0}
.stack li{background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:8px;padding:3px 9px;font:500 12px var(--mono);color:var(--soft)}
.pcard footer{display:flex;gap:14px;align-items:center;font-size:13px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:14px}
.link{font-weight:700;text-decoration:none;color:var(--cyan)}.muted{color:var(--dim)}
.empty{color:var(--soft);display:none;padding:20px 0}

/* GITHUB */
.repos{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:14px;perspective:1200px}
.repo{border:1px solid var(--line);border-radius:16px;padding:16px 18px;text-decoration:none;display:flex;flex-direction:column;gap:6px;background:var(--glass);transform:rotateX(var(--rx,0)) rotateY(var(--ry,0));transition:transform .25s ease-out,border-color .3s}
.repo:hover{border-color:rgba(34,211,238,.5)}.repo strong{font-weight:700}.repo span{color:var(--soft);font-size:14px}.repo small{color:var(--dim);font:12px var(--mono);margin-top:auto}
.langbar{display:flex;height:12px;border-radius:99px;overflow:hidden;margin:0 0 12px;background:var(--glass);box-shadow:0 0 30px rgba(167,139,250,.25)}
.legend{display:flex;flex-wrap:wrap;gap:16px;font:13px var(--sans);color:var(--soft);margin-bottom:28px}
.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:7px;vertical-align:-1px}

/* BENTO */
.bento{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px}
.tile{grid-column:span 3;padding:26px;border-radius:24px;background:linear-gradient(165deg,rgba(255,255,255,.06),rgba(255,255,255,.012));border:1px solid var(--line)}
.tile.wide{grid-column:span 6}.tile.third{grid-column:span 2}
.tile h3{font:700 18px var(--display);margin:0 0 14px;letter-spacing:-.01em}
.list{list-style:none;padding:0;margin:0}.list li{padding:12px 0;border-bottom:1px solid var(--line)}.list li:last-child{border:0;padding-bottom:0}
.list strong{display:block}.list a{text-decoration:none;color:var(--cyan)}.list span{color:var(--soft);font-size:15px}
.rank{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}.rank span{font:700 15px var(--mono);color:var(--ink);background:rgba(167,139,250,.12);border:1px solid rgba(167,139,250,.3);padding:6px 10px;border-radius:10px}
.skills{display:grid;gap:14px;margin:0}.skills div{display:grid;grid-template-columns:200px 1fr;gap:14px;align-items:baseline}
.skills dt{font:700 14px var(--sans);color:var(--soft)}.skills dd{margin:0;display:flex;flex-wrap:wrap;gap:8px}
.skills dd span{border:1px solid var(--line);border-radius:8px;padding:4px 11px;font-size:14px;background:var(--glass);transition:all .2s}
.skills dd span:hover{border-color:var(--cyan);color:var(--cyan);transform:translateY(-2px)}
.certs{display:flex;flex-wrap:wrap;gap:8px}.certs a{text-decoration:none;border:1px solid var(--line);border-radius:10px;padding:8px 13px;font-size:14px;background:var(--glass);transition:border-color .2s}.certs a:hover{border-color:var(--violet)}

/* CONTACT */
.contact{text-align:center;position:relative}
.contact h2{font-size:clamp(40px,8vw,104px);line-height:.95;margin-bottom:22px}
.contact p{color:var(--soft);margin:0 auto 32px;max-width:54ch;font-size:17px}.contact .cta{justify-content:center}
.orb{width:min(420px,70vw);aspect-ratio:1;margin:0 auto -180px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0%,#a78bfa 18%,#22d3ee 45%,rgba(6,6,11,0) 70%);filter:blur(30px);opacity:.35;animation:breathe 6s ease-in-out infinite}
@keyframes breathe{50%{transform:scale(1.12);opacity:.5}}
footer.site{border-top:1px solid var(--line);padding:26px 0;font-size:13px;color:var(--dim)}
footer.site .wrap{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%) translateY(90px);background:var(--ink);color:#06060b;padding:12px 18px;border-radius:12px;font-weight:700;transition:transform .25s;visibility:hidden;z-index:40}
.toast.show{transform:translateX(-50%) translateY(0);visibility:visible}
.reveal{opacity:0;transform:translateY(30px);transition:opacity .8s,transform .8s cubic-bezier(.2,.8,.2,1)}.reveal.in{opacity:1;transform:none}

/* LAB: terminal, simulator, case-study modal */
.lab-grid{display:grid;grid-template-columns:1fr 1.25fr;gap:20px;margin-top:36px}
.panel{border:1px solid var(--line);background:linear-gradient(160deg,rgba(255,255,255,.05),rgba(255,255,255,.015));border-radius:20px;padding:20px;backdrop-filter:blur(8px)}
.panel h3{margin:0 0 4px;font:800 18px var(--display)}.panel .hint{margin:0 0 14px;color:var(--dim);font-size:13px}
.term{font:13.5px/1.55 var(--mono);display:flex;flex-direction:column;height:380px}
.term-out{flex:1;overflow:auto;white-space:pre-wrap;word-break:break-word;color:var(--soft);padding-right:6px}
.term-out .c{color:var(--cyan)}.term-out .k{color:var(--violet)}.term-out a{color:var(--cyan)}
.term-in{display:flex;gap:8px;align-items:center;border-top:1px solid var(--line);padding-top:10px;margin-top:8px}
.term-in span{color:var(--coral)}.term-in input{flex:1;background:none;border:0;outline:0;color:var(--ink);font:inherit;min-height:32px}
.sim-ctl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px;margin-bottom:12px}
.sim-ctl label{font-size:12.5px;color:var(--soft);display:flex;flex-direction:column;gap:4px}.sim-ctl label{position:relative}.sim-ctl output{position:absolute;right:0;top:0;color:var(--ink);font-weight:700}
.sim-ctl input[type=range]{width:100%;accent-color:#22d3ee}.sim-ctl select{background:var(--bg2);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px}
#simCv{width:100%;height:190px;border-radius:14px;background:rgba(0,0,0,.35);border:1px solid var(--line);display:block}
.sim-m{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}
.sim-m div{background:var(--glass);border:1px solid var(--line);border-radius:12px;padding:8px 10px}.sim-m b{display:block;font:800 18px var(--display)}.sim-m small{color:var(--dim);font-size:11.5px}
.sim-m .bad b{color:var(--coral)}
.sim-note{font-size:12px;color:var(--dim);margin:10px 0 0}
.cs-btn{background:none;border:0;cursor:pointer;font:inherit;font-weight:700;padding:0}
.cs{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:rgba(3,3,8,.7);backdrop-filter:blur(8px)}.cs[hidden]{display:none}
.cs-card{width:min(720px,100%);max-height:88svh;overflow:auto;border:1px solid var(--line);border-radius:22px;background:var(--bg2);padding:26px;box-shadow:0 30px 90px rgba(0,0,0,.6)}
.cs-card h3{margin:6px 0 4px;font:800 24px var(--display)}.cs-card h4{margin:20px 0 6px;font:700 13px var(--sans);color:var(--cyan);letter-spacing:.06em;text-transform:uppercase}
.cs-card p{margin:0;color:var(--soft)}.cs-x{float:right;background:var(--glass);border:1px solid var(--line);color:var(--ink);border-radius:10px;width:40px;height:40px;font-size:20px;cursor:pointer}
.cs-hl{display:flex;gap:12px;align-items:baseline;margin:8px 0}.cs-hl b{min-width:96px;font:800 17px var(--display);background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
@media (max-width:900px){.lab-grid{grid-template-columns:1fr}.sim-m{grid-template-columns:repeat(2,minmax(0,1fr))}}
/* DIGITAL TWIN */
.dotg{width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 0 3px rgba(52,211,153,.2),0 0 12px #34d399;flex:none}
.twin-fab{position:fixed;right:20px;bottom:20px;z-index:34;display:flex;align-items:center;gap:10px;min-height:54px;padding:0 20px 0 8px;border-radius:99px;border:1px solid rgba(255,255,255,.18);background:rgba(12,12,22,.82);backdrop-filter:blur(14px);color:var(--ink);font:700 15px var(--sans);cursor:pointer;box-shadow:0 20px 50px -15px rgba(167,139,250,.6);transition:transform .2s,border-color .2s}
.twin-fab:hover{transform:translateY(-2px);border-color:rgba(34,211,238,.6)}
.tw-av{position:relative;width:38px;height:38px;flex:none;border-radius:50%;display:grid;place-items:center;font:900 13px var(--display);color:#06060b;background:var(--grad)}
.twin-fab .tw-av:after,.tw-head .tw-av:after{content:"";position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:#34d399;border:2px solid #0c0c16}
.twin{padding:0;position:fixed;right:20px;bottom:90px;z-index:35;width:min(420px,calc(100vw - 24px));height:min(640px,calc(100svh - 112px));display:flex;flex-direction:column;border-radius:24px;background:rgba(10,10,20,.93);backdrop-filter:blur(22px) saturate(140%);border:1px solid rgba(255,255,255,.12);box-shadow:0 40px 100px -20px rgba(0,0,0,.9),0 0 0 1px rgba(167,139,250,.12);opacity:0;transform:translateY(16px) scale(.97);transform-origin:100% 100%;transition:opacity .2s,transform .25s cubic-bezier(.2,.8,.2,1);overflow:hidden}
.twin.open{opacity:1;transform:none}
.tw-head{display:flex;align-items:center;gap:12px;padding:16px 16px 14px 18px;border-bottom:1px solid var(--line)}
.tw-head strong{display:block;font:700 16px var(--sans);letter-spacing:-.01em}
.tw-st{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--soft)}
.tw-x{margin-left:auto;width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:var(--glass);color:var(--soft);font:400 22px/1 var(--sans);cursor:pointer}
.tw-x:hover{color:var(--ink)}
.tw-body{flex:1;overflow-y:auto;padding:18px;display:flex;flex-direction:column;gap:14px;overscroll-behavior:contain}
.tw-msg{display:flex;flex-direction:column;gap:8px;max-width:94%}.tw-msg.me{align-self:flex-end;align-items:flex-end}
.tw-b{padding:11px 14px;border-radius:16px;font-size:14.5px;line-height:1.55;white-space:pre-line;overflow-wrap:anywhere}
.tw-msg.bot .tw-b{background:rgba(255,255,255,.06);border:1px solid var(--line);border-top-left-radius:6px}
.tw-msg.me .tw-b{background:var(--grad);color:#06060b;font-weight:600;border-top-right-radius:6px}
.tw-links{display:flex;flex-wrap:wrap;gap:8px}
.tw-links a{display:inline-flex;align-items:center;min-height:38px;padding:0 14px;border-radius:10px;border:1px solid rgba(34,211,238,.35);background:rgba(34,211,238,.08);color:var(--cyan);font:700 13.5px var(--sans);text-decoration:none}
.tw-links a:hover{background:rgba(34,211,238,.16)}
.tw-chips{display:flex;flex-direction:column;gap:6px;align-items:stretch}
.tw-chip{text-align:left;min-height:42px;padding:8px 14px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--ink);font:600 14px var(--sans);cursor:pointer;transition:border-color .2s,color .2s}
.tw-chip:hover{border-color:var(--cyan);color:var(--cyan)}
.tw-pills{display:flex;gap:6px;padding:10px 14px 0;overflow-x:auto;scrollbar-width:none}
.tw-pills::-webkit-scrollbar{display:none}
.tw-pills button{flex:none;min-height:38px;padding:0 14px;border-radius:99px;border:1px solid var(--line);background:var(--glass);color:var(--soft);font:600 13px var(--sans);cursor:pointer}
.tw-pills button:hover{color:var(--ink);border-color:rgba(255,255,255,.25)}
.tw-form{display:flex;gap:8px;padding:12px 14px 6px}
.tw-form input{flex:1;min-height:48px;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);padding:0 16px;font:16px var(--sans)}
.tw-form input:focus-visible{outline:2px solid var(--cyan);outline-offset:1px}
.tw-form button{width:48px;min-height:48px;border-radius:14px;border:0;background:var(--grad);color:#06060b;font:900 18px var(--sans);cursor:pointer}
.tw-note{margin:0;padding:2px 18px 12px;font-size:12px;color:var(--dim);text-align:center}
.dots{display:inline-flex;gap:4px;padding:4px 0}.dots i{width:6px;height:6px;border-radius:50%;background:var(--soft);animation:blink 1.2s infinite}.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}
@keyframes blink{0%,60%,100%{opacity:.25;transform:none}30%{opacity:1;transform:translateY(-3px)}}
.btn.twin-btn{border-color:rgba(34,211,238,.4);background:rgba(34,211,238,.08)}
.btn.twin-btn:hover{border-color:var(--cyan)}
@media (max-width:900px){nav .twin-nav{display:none}}
@media (max-width:640px){.twin{right:8px;left:8px;bottom:8px;width:auto;height:min(84svh,700px)}.twin-fab{right:14px;bottom:14px;padding:0 8px}.twin-fab .l{display:none}.tw-open .twin-fab{display:none}}
@media (max-width:900px){
  .hero-inner{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}
  nav ul{display:none}nav .btn{margin-left:auto}
  .tl:before,.tl:after{left:14px}.tl-item{grid-template-columns:1fr;gap:0;padding-left:44px}
  .tl-item.left .tl-card,.tl-item.right .tl-card{grid-column:1}
  .tl-dot{left:14px}.tl-year{position:static;transform:none;display:block;font-size:52px;margin-bottom:-14px}
  .tl-item.left .tl-card,.tl-item.right .tl-card{transform:rotateY(-25deg) translateX(40px)}
  .tl-item.in .tl-card{transform:none}
  .tile,.tile.third{grid-column:span 6}.skills div{grid-template-columns:1fr;gap:6px}
  .search{margin-left:0;width:100%}
}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}.reveal,.tl-card{opacity:1!important;transform:none!important}}
@media print{.twin,.twin-fab,nav,.aurora,.grid-floor,#net,.tools,.marquee{display:none}body{background:#fff;color:#000}}
</style>
</head>
<body>
<div class="aurora"></div><div class="grid-floor"></div><div class="progress" id="progress"></div>
<nav aria-label="Main">
  <a class="mark" href="#top">${esc(profile.name.toUpperCase())}</a>
  <ul><li><a href="#journey">Journey</a></li><li><a href="#lab">Lab</a></li><li><a href="#projects">Projects</a></li><li><a href="#github">GitHub</a></li><li><a href="#about">About</a></li></ul>
  <button class="btn sm twin-nav" type="button" data-twin>Ask my twin</button>
  <a class="btn primary sm" href="#contact">Hire me</a>
</nav>

<header class="hero" id="top">
  <canvas id="net" aria-hidden="true"></canvas>
  <div class="wrap hero-inner">
    <div class="hero-3d" id="hero3d">
      <span class="status"><i></i>${esc(profile.status)}${profile.location ? ` · ${esc(profile.location)}` : ""}</span>
      <h1 class="name"><span class="w"><span class="back" aria-hidden="true">${esc(first)}</span><span class="front">${esc(first)}</span></span><span class="w two"><span class="back" aria-hidden="true">${esc(last)}</span><span class="front">${esc(last)}</span></span></h1>
      <div class="roles">I'm a <span class="roller" id="roller">${(profile.roles || [profile.headline]).map((r, i) => `<b class="${i ? "" : "on"}">${esc(r)}</b>`).join("")}</span></div>
      <p class="pitch">${esc(profile.pitch)}</p>
      <div class="cta">
        ${hasResume ? `<a class="btn primary" href="${esc(profile.links.resume)}" download>Download resume ↓</a>` : `<a class="btn primary" href="#projects">Explore my work →</a>`}
        <button class="btn twin-btn" type="button" data-twin><span class="dotg"></span>Interview my digital twin</button>
        <a class="btn" href="${esc(profile.links.github)}" target="_blank" rel="noopener">GitHub ↗</a>
        <a class="btn" href="${esc(profile.links.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a>
        ${profile.email ? `<button class="btn" data-copy="${esc(profile.email)}">Copy email</button>` : ""}
      </div>
    </div>
    <div class="stats">${profile.stats.map((s) => `<div class="stat"><b data-count="${esc(s.value)}">${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("")}</div>
  </div>
  <a class="scroll-cue" href="#journey"><i></i>Scroll</a>
</header>

<div class="marquee" aria-hidden="true"><div class="track">${[...allStack, ...allStack].map((s) => `<span>${esc(s)}</span>`).join("")}</div></div>

<main>
  <section id="journey">
    <div class="wrap">
      <div class="reveal"><span class="kicker">The journey</span><h2>${esc((profile.timeline || [])[0]?.year || "")} → <em>today</em></h2>
      <p class="sub">From a community stage to research labs and distributed systems: the years that shaped how I build.</p></div>
      <ol class="tl" id="tl">${timeline}</ol>
    </div>
  </section>

  <section id="lab">
    <div class="wrap">
      <div class="reveal"><span class="kicker">The lab</span><h2>Poke <em>around</em></h2>
      <p class="sub">A terminal that knows my résumé, and a small model of the request path I design systems around.</p></div>
      <div class="lab-grid reveal">
        <div class="panel term"><h3>Terminal</h3><p class="hint">Type <b>help</b>. Everything it prints comes from this site's data.</p>
          <div class="term-out" id="termOut" aria-live="polite"></div>
          <form class="term-in" id="termForm"><span>$</span><input id="termIn" type="text" autocomplete="off" spellcheck="false" aria-label="Terminal command" placeholder="help"></form></div>
        <div class="panel"><h3>Request path simulator</h3><p class="hint">Cache in front of a pool of servers. Push the traffic up and watch queues, tail latency and drops.</p>
          <div class="sim-ctl">
            <label>Traffic <output id="oRps">400</output><input id="sRps" type="range" min="50" max="1500" step="10" value="400"></label>
            <label>Cache hit rate <output id="oHit">60%</output><input id="sHit" type="range" min="0" max="95" step="5" value="60"></label>
            <label>Servers <output id="oSrv">4</output><input id="sSrv" type="range" min="1" max="8" step="1" value="4"></label>
            <label>Balancer<select id="sPol"><option value="rr">Round robin</option><option value="lc">Least connections</option><option value="rnd">Random</option></select></label>
          </div>
          <canvas id="simCv" width="720" height="190" role="img" aria-label="Live diagram of requests flowing through a cache to servers"></canvas>
          <div class="sim-m"><div><b id="mTp">0</b><small>served / s</small></div><div><b id="mP50">0</b><small>p50 ms</small></div><div><b id="mP99">0</b><small>p99 ms</small></div><div id="mErrBox"><b id="mErr">0%</b><small>dropped</small></div></div>
          <p class="sim-note">An illustrative model (each server handles about 150 req/s, cache hit about 2 ms). It is not a benchmark of any system I built.</p></div>
      </div>
    </div>
  </section>

  <section id="projects">
    <div class="wrap">
      <div class="reveal"><span class="kicker">Selected work</span><h2>Systems I've <em>built and measured</em></h2>
      <p class="sub">Every headline number comes from a run I measured. Hover a card to tilt it; filter by what you're hiring for.</p></div>
      <div class="tools" role="toolbar" aria-label="Filter projects">
        <button class="chip" aria-pressed="true" data-cat="*">All</button>
        ${categories.map((c) => `<button class="chip" aria-pressed="false" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}
        <input class="search" id="q" type="search" placeholder="Search: Go, Kafka, LangGraph…" aria-label="Search projects">
      </div>
      <div class="pgrid" id="grid">${cards.map(projectCard).join("")}</div>
      <p class="empty" id="empty">No projects match that filter.</p>
    </div>
  </section>

  <section id="github">
    <div class="wrap">
      <div class="reveal"><span class="kicker">Live from GitHub</span><h2>What I'm <em>pushing</em></h2>
      <p class="sub" id="repos-note">${github.fetchedAt ? `Synced automatically from github.com/${esc(profile.githubUser)}: ${github.user ? github.user.publicRepos : github.repos.length} public repositories.` : `Synced automatically from github.com/${esc(profile.githubUser)}.`}</p></div>
      ${langs.length ? `<div class="langbar">${langs.map(([l, b], i) => `<span title="${esc(l)}" style="width:${((b / langSum) * 100).toFixed(2)}%;background:${["#22d3ee", "#a78bfa", "#ff7a6b", "#34d399", "#fbbf24", "#60a5fa", "#f472b6", "#94a3b8"][i]}"></span>`).join("")}</div>
      <div class="legend">${langs.map(([l, b], i) => `<span><i style="background:${["#22d3ee", "#a78bfa", "#ff7a6b", "#34d399", "#fbbf24", "#60a5fa", "#f472b6", "#94a3b8"][i]}"></i>${esc(l)} ${((b / langSum) * 100).toFixed(1)}%</span>`).join("")}</div>` : ""}
      <div class="repos" id="repos">${moreRepos.map(repoTile).join("")}</div>
    </div>
  </section>

  <section id="about">
    <div class="wrap">
      <div class="reveal"><span class="kicker">Beyond the code</span><h2>Recognition, <em>open source</em> &amp; craft</h2></div>
      <div class="bento reveal">
        <div class="tile">
          <h3>Open source</h3>
          <ul class="list">${profile.openSource.map((o) => `<li><strong><a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.name)} ↗</a></strong><span>${esc(o.text)}</span></li>`).join("")}</ul>
        </div>
        <div class="tile">
          <h3>Recognition</h3>
          <ul class="list">${profile.achievements.map((a) => `<li><strong>${esc(a.title)}</strong><span>${esc(a.text)}</span></li>`).join("")}</ul>
        </div>
        <div class="tile third"><h3>Education</h3><ul class="list">${profile.education.map((e) => `<li><strong>${esc(e.degree)}</strong><span>${esc(e.school)}<br>${esc(e.dates)} · ${esc(e.detail)}</span></li>`).join("")}</ul></div>
        <div class="tile" style="grid-column:span 4"><h3>Certifications</h3><div class="certs">${profile.certifications.map((c) => `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)} ↗</a>`).join("")}</div></div>
        <div class="tile wide"><h3>Toolbox</h3><dl class="skills">${Object.entries(profile.skills).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v.map((s) => `<span>${esc(s)}</span>`).join("")}</dd></div>`).join("")}</dl></div>
      </div>
    </div>
  </section>

  <section id="contact" class="contact">
    <div class="orb" aria-hidden="true"></div>
    <div class="wrap reveal">
      <span class="kicker">Let's talk</span>
      <h2>Let's build something <em>that doesn't break.</em></h2>
      <p>I'm looking for full-time software engineering roles in backend, AI/ML and distributed systems. The fastest way to reach me is LinkedIn.</p>
      <div class="cta">
        <a class="btn primary" href="${esc(profile.links.linkedin)}" target="_blank" rel="noopener">Message me on LinkedIn ↗</a>
        ${profile.email ? `<a class="btn" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>` : ""}
        ${hasResume ? `<a class="btn" href="${esc(profile.links.resume)}" download>Resume (PDF)</a>` : ""}
        <a class="btn" href="${esc(profile.links.github)}" target="_blank" rel="noopener">GitHub ↗</a>
      </div>
    </div>
  </section>
</main>

<footer class="site"><div class="wrap">
  <span>© ${builtAt.getFullYear()} ${esc(profile.name)}</span>
  <span>Auto-built ${builtAt.toISOString().slice(0, 10)}${github.fetchedAt ? ` · GitHub synced ${github.fetchedAt.slice(0, 10)}` : ""} · "synthetic data" means measured on generated test data</span>
</div></footer>
<section class="twin" id="twin" role="dialog" aria-label="Chat with Yashvi's digital twin" hidden>
  <header class="tw-head"><div class="tw-av" aria-hidden="true">YS</div><div><strong>Yashvi's digital twin</strong><span class="tw-st"><i class="dotg"></i>Available for opportunities</span></div><button class="tw-x" id="twClose" type="button" aria-label="Close chat">×</button></header>
  <div class="tw-body" id="twBody" aria-live="polite"></div>
  <div class="tw-pills" id="twPills"></div>
  <form class="tw-form" id="twForm"><input id="twIn" type="text" autocomplete="off" maxlength="200" placeholder="Ask me anything about my work" aria-label="Your question"><button type="submit" aria-label="Send question">→</button></form>
  <p class="tw-note">Answers come from the verified facts on this site, not a language model.</p>
</section>
<button class="twin-fab" id="twinFab" type="button" aria-haspopup="dialog" aria-controls="twin" aria-expanded="false"><span class="tw-av" aria-hidden="true">YS</span><span class="l">Ask my digital twin</span></button>
<div class="cs" id="cs" role="dialog" aria-modal="true" aria-label="Project case study" hidden><div class="cs-card" id="csCard"></div></div>
<div class="toast" id="toast" role="status"></div>

<script>
{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;

  // ---- 3D network in the hero (canvas, no libraries) ----
  const cv = $("#net"), ctx = cv.getContext("2d");
  const labels = ${JSON.stringify(netLabels)};
  const N = innerWidth < 700 ? 70 : 120, pts = [], edges = [], packets = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i;
    const j = 0.86 + Math.random() * 0.28;
    pts.push({ x: Math.cos(th) * r * j, y: y * j, z: Math.sin(th) * r * j, label: i % Math.floor(N / labels.length) === 3 ? labels[(i / Math.floor(N / labels.length)) | 0] : null });
  }
  for (let i = 0; i < N; i++) {
    const d = pts.map((p, k) => [k, (p.x - pts[i].x) ** 2 + (p.y - pts[i].y) ** 2 + (p.z - pts[i].z) ** 2]).sort((a, b) => a[1] - b[1]);
    for (let k = 1; k <= 3; k++) if (d[k][0] > i || !edges.some((e) => e[0] === d[k][0] && e[1] === i)) edges.push([i, d[k][0]]);
  }
  const spawn = () => packets.push({ e: edges[(Math.random() * edges.length) | 0], t: 0, v: 0.008 + Math.random() * 0.012 });
  for (let i = 0; i < 26; i++) { spawn(); packets[i].t = Math.random(); }
  let W, H, dpr, rot = 0, tx = 0, ty = 0, mx = 0, my = 0, visible = true;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const ro = new ResizeObserver(size); ro.observe(cv); size();
  const io0 = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io0.observe(cv);
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  const proj = (p) => {
    const cy = Math.cos(rot + tx), sy = Math.sin(rot + tx), cx = Math.cos(0.35 + ty), sx = Math.sin(0.35 + ty);
    const x1 = p.x * cy - p.z * sy, z1 = p.x * sy + p.z * cy, y1 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;
    const R = Math.min(W, H) * (W > 900 ? 0.42 : 0.4), f = 2.6, s = f / (f + z2);
    const ox = W > 900 ? W * 0.72 : W * 0.78, oy = W > 900 ? H * 0.5 : H * 0.2;
    return { x: ox + x1 * R * s, y: oy + y1 * R * s, z: z2, s };
  };
  const frame = () => {
    if (visible) {
      ctx.clearRect(0, 0, W, H); ctx.globalAlpha = W > 900 ? 1 : 0.5;
      if (!reduce) rot += 0.0016;
      tx += (mx * 0.6 - tx) * 0.04; ty += (my * 0.4 - ty) * 0.04;
      const P = pts.map(proj);
      for (const [a, b] of edges) {
        const A = P[a], B = P[b], depth = (2 - (A.z + B.z) / 2) / 3;
        ctx.strokeStyle = "rgba(167,139,250," + (0.05 + depth * 0.22).toFixed(3) + ")"; ctx.lineWidth = 0.6 + depth * 0.6;
        ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      }
      const order = P.map((p, i) => i).sort((a, b) => P[b].z - P[a].z);
      for (const i of order) {
        const p = P[i], depth = (1.2 - p.z) / 2.4, r = (pts[i].label ? 3.4 : 1.8) * p.s * 1.4;
        ctx.fillStyle = pts[i].label ? "rgba(34,211,238," + (0.35 + depth * 0.65) + ")" : "rgba(220,215,255," + (0.15 + depth * 0.6) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
        if (pts[i].label && p.z < 0.1 && W > 900 && p.x > W * 0.56) { ctx.font = "600 " + Math.round(11 + 3 * p.s) + "px Manrope, sans-serif"; ctx.fillStyle = "rgba(243,241,250," + Math.max(0, 0.9 - p.z * 3).toFixed(2) + ")"; ctx.fillText(pts[i].label, p.x + 8, p.y + 4); }
      }
      for (let k = packets.length - 1; k >= 0; k--) {
        const pk = packets[k]; if (!reduce) pk.t += pk.v;
        if (pk.t >= 1) { packets.splice(k, 1); spawn(); continue; }
        const A = P[pk.e[0]], B = P[pk.e[1]], x = A.x + (B.x - A.x) * pk.t, y = A.y + (B.y - A.y) * pk.t;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, "rgba(255,122,107,.95)"); g.addColorStop(1, "rgba(255,122,107,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.283); ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  };
  frame();

  // ---- hero parallax tilt ----
  const h3 = $("#hero3d");
  if (fine && !reduce) addEventListener("pointermove", (e) => { h3.style.setProperty("--ry", ((e.clientX / innerWidth - 0.5) * 8).toFixed(2) + "deg"); h3.style.setProperty("--rx", (-(e.clientY / innerHeight - 0.5) * 6).toFixed(2) + "deg"); });

  // ---- rotating role ----
  const roles = $$("#roller b"); let ri = 0;
  if (roles.length > 1 && !reduce) setInterval(() => { const cur = roles[ri]; cur.classList.replace("on", "out"); setTimeout(() => cur.classList.remove("out"), 700); ri = (ri + 1) % roles.length; roles[ri].classList.add("on"); }, 2600);

  // ---- count-up stats ----
  const countUp = (el) => {
    const m = el.dataset.count.match(/^([\\d.,]+)(.*)$/); if (!m || reduce) return;
    const end = parseFloat(m[1].replace(/,/g, "")), dec = (m[1].split(".")[1] || "").length, t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 1400), v = end * (1 - Math.pow(1 - k, 3)); el.textContent = v.toFixed(dec) + m[2]; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  $$("[data-count]").forEach(countUp);

  // ---- 3D tilt + glare on cards ----
  if (fine && !reduce) $$("[data-tilt]").forEach((el) => {
    const max = el.classList.contains("tl-card") ? 5 : 9;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", ((x - 0.5) * max * 2).toFixed(2) + "deg"); el.style.setProperty("--rx", (-(y - 0.5) * max * 2).toFixed(2) + "deg");
      el.style.setProperty("--gx", (x * 100).toFixed(1) + "%"); el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      if (el.classList.contains("tl-card") && el.closest(".tl-item.in")) el.style.transform = "rotateX(var(--rx)) rotateY(var(--ry))";
    });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); if (el.classList.contains("tl-card")) el.style.transform = ""; });
  });

  // ---- reveals ----
  const ioR = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); ioR.unobserve(e.target); } }), { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  $$(".reveal,.tl-item").forEach((el) => ioR.observe(el));

  // ---- scroll progress + timeline fill ----
  const tl = $("#tl"), bar = $("#progress");
  const onScroll = () => {
    const h = document.documentElement; bar.style.transform = "scaleX(" + (h.scrollTop / (h.scrollHeight - h.clientHeight || 1)).toFixed(4) + ")";
    const r = tl.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
    tl.style.setProperty("--p", (p * 100).toFixed(1) + "%");
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---- filters + search ----
  let cat = "*";
  const apply = () => {
    const q = $("#q").value.trim().toLowerCase(); let shown = 0;
    $$("#grid .pcard").forEach((c) => {
      const ok = (cat === "*" || c.dataset.cats.split("|").includes(cat)) && (!q || q.split(/\\s+/).every((w) => c.dataset.search.includes(w)));
      c.hidden = !ok; if (ok) shown++;
    });
    $("#empty").style.display = shown ? "none" : "block";
  };
  $$(".chip").forEach((b) => b.onclick = () => { cat = b.dataset.cat; $$(".chip").forEach((x) => x.setAttribute("aria-pressed", x === b)); apply(); });
  $("#q").oninput = apply;

  // ---- relative dates, copy email ----
  const ago = (iso) => { const d = (Date.now() - new Date(iso)) / 864e5; return d < 1 ? "today" : d < 2 ? "yesterday" : d < 30 ? Math.floor(d) + " days ago" : d < 365 ? Math.floor(d / 30) + " mo ago" : Math.floor(d / 365) + " yr ago"; };
  const relabel = () => $$("[data-pushed]").forEach((el) => { const t = ago(el.dataset.pushed); el.textContent = el.closest(".pcard") ? "updated " + t : t; });
  relabel();
  const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 1800); };
  $$("[data-copy]").forEach((b) => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast("Email copied"); } catch { toast(b.dataset.copy); } });

  // ---- digital twin: retrieval over verified facts, no model, no network ----
  const TW = ${JSON.stringify(twinPayload).replace(/</g, "\\u003c")};
  const twEl = $("#twin"), twBody = $("#twBody"), twIn = $("#twIn"), fab = $("#twinFab");
  const STOP = new Set("a an the is are do does did you your i me my of to in on for with and or can could would please it this that any some be am at as by from if so just".split(" "));
  const stem = (w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
  const words = (x) => x.toLowerCase().match(/[a-z0-9+#]+/g) || [];
  const qtok = (x) => words(x).filter((w) => !STOP.has(w)).map(stem);
  const plain = (x) => " " + words(x).join(" ") + " ";
  TW.kb.forEach((e) => { e.keyset = new Set(e.keys.flatMap((k) => words(k)).map(stem)); e.multi = e.keys.filter((k) => k.indexOf(" ") > 0).map((k) => " " + words(k).join(" ") + " "); e.nq = plain(e.q); });
  const DEF = ["What projects are you most proud of?", "What are your skills?", "Are you available for opportunities?", "How can I reach you?"];
  const lin = TW.linkedin ? [TW.linkedin] : [];
  const answer = (raw) => {
    const q = raw.trim(), pq = plain(q);
    if (/^(hi|hello|hey|yo|hola|good (morning|afternoon|evening))( there)?[!. ]*$/i.test(q)) return { text: "Hi! Ask me about my projects, skills or experience, or pick a question below.", follow: TW.starters.slice(0, 4) };
    if (/^(thanks|thank you|thx|ty|cheers)/i.test(q)) return { text: "Anytime. If you'd like to talk to the real me, LinkedIn is the fastest way.", links: lin, follow: DEF.slice(0, 3) };
    if (/^(bye|goodbye|see you)/i.test(q)) return { text: "Thanks for stopping by.", links: lin, follow: [] };
    const exact = TW.kb.find((e) => e.nq === pq);
    if (exact) return exact;
    let best = null, bl = 0;
    TW.kb.forEach((e) => (e.phrases || []).forEach((p) => { const np = " " + p + " "; if (pq.indexOf(np) >= 0 && p.length > bl) { best = e; bl = p.length; } }));
    if (best) return best;
    const hit = TW.techs.filter((t) => t.names.some((n) => (n === "go" ? /\\bGo\\b|golang/.test(q) : pq.indexOf(" " + n + " ") >= 0)));
    if (hit.length) { const h = hit.slice(0, 2); return { text: h.map((t) => t.text).join("\\n\\n"), links: h.flatMap((t) => t.links).slice(0, 2), follow: h.flatMap((t) => t.follow).concat(DEF).slice(0, 3) }; }
    const qt = new Set(qtok(q));
    let top = null, ts = 0;
    TW.kb.forEach((e) => { let sc = 0; qt.forEach((w) => { if (e.keyset.has(w)) sc += 3; }); e.multi.forEach((m) => { if (pq.indexOf(m) >= 0) sc += 4; }); sc = sc ? sc - e.keyset.size * 0.01 : 0; if (sc > ts) { top = e; ts = sc; } });
    if (top && ts >= 2.5) return top;
    if (/^(do you|have you|are you|can you|did you)[^?]*(know|use|used|using|work with|worked with|familiar|experience)/i.test(q)) { const sk = TW.kb.find((e) => e.id === "skills"); return { text: "I don't see that on my verified list, so I won't claim it. Here's what I do work with:\\n" + sk.text, follow: ["What projects are you most proud of?", "How can I reach you?"] }; }
    return { text: "I don't have a verified answer for that, and I'd rather not guess. Try one of these, or ask the real me on LinkedIn.", links: lin, follow: TW.starters.slice(0, 4), miss: true };
  };
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
  const say = (who, text, links, chips) => {
    twBody.querySelectorAll(".tw-chips").forEach((c) => c.remove());
    const row = el("div", "tw-msg " + who); row.appendChild(el("div", "tw-b", text));
    if (links && links.length) { const l = el("div", "tw-links"); links.forEach((k) => { const a = el("a", "", k.label + " ↗"); a.href = k.url; if (/^https?:/.test(k.url)) { a.target = "_blank"; a.rel = "noopener"; } l.appendChild(a); }); row.appendChild(l); }
    if (chips && chips.length) { const c = el("div", "tw-chips"); chips.forEach((q) => { const b = el("button", "tw-chip", q); b.type = "button"; b.onclick = () => ask(q); c.appendChild(b); }); row.appendChild(c); }
    twBody.appendChild(row); twBody.scrollTop = twBody.scrollHeight; return row;
  };
  let busy = false;
  const ask = (raw) => {
    const q = (raw || "").trim(); if (!q || busy) return;
    say("me", q); busy = true;
    const typing = el("div", "tw-msg bot"); const d = el("div", "tw-b"); d.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; typing.appendChild(d); twBody.appendChild(typing); twBody.scrollTop = twBody.scrollHeight;
    const r = answer(q);
    setTimeout(() => {
      typing.remove();
      const mine = plain(q), seen = r.nq || "";
      const follow = (r.follow && r.follow.length ? r.follow : DEF).filter((f) => plain(f) !== mine && plain(f) !== seen).slice(0, 3);
      say("bot", r.text, r.links, follow); busy = false;
    }, reduce ? 0 : 450 + Math.min(500, r.text.length));
  };
  let started = false;
  const openTwin = () => {
    twEl.hidden = false; document.body.classList.add("tw-open"); fab.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => twEl.classList.add("open"));
    if (!started) { started = true; say("bot", TW.intro, [], TW.starters); }
    setTimeout(() => twIn.focus({ preventScroll: true }), 80);
  };
  const closeTwin = () => {
    twEl.classList.remove("open"); document.body.classList.remove("tw-open"); fab.setAttribute("aria-expanded", "false");
    setTimeout(() => { if (!twEl.classList.contains("open")) twEl.hidden = true; }, 240); fab.focus({ preventScroll: true });
  };
  TW.pills.forEach((p) => { const b = el("button", "", p.label); b.type = "button"; b.onclick = () => { if (twEl.hidden) openTwin(); ask(p.q); }; $("#twPills").appendChild(b); });
  $$("[data-twin]").forEach((b) => b.addEventListener("click", () => openTwin()));
  fab.onclick = () => (twEl.hidden ? openTwin() : closeTwin());
  $("#twClose").onclick = closeTwin;
  $("#twForm").onsubmit = (e) => { e.preventDefault(); const v = twIn.value; twIn.value = ""; ask(v); };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !twEl.hidden) closeTwin(); });
  if (location.hash === "#twin") openTwin();

  // ---- lab: terminal ----
  const LAB = ${JSON.stringify(labPayload).replace(/</g, "\\u003c")};
  const tOut = $("#termOut"), tIn = $("#termIn");
  const tPrint = (t, cls) => { const d = document.createElement("div"); if (cls) d.className = cls; d.textContent = t; tOut.appendChild(d); tOut.scrollTop = tOut.scrollHeight; };
  const tLink = (label, url) => { const d = document.createElement("div"); const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = label; d.appendChild(a); tOut.appendChild(d); };
  const CMDS = {
    help: () => tPrint("Commands: about, projects, skills, github, linkedin, resume, contact, open <project>, twin, clear"),
    about: () => { tPrint(LAB.name, "c"); tPrint(LAB.headline); if (LAB.status) tPrint(LAB.status); },
    projects: () => LAB.projects.forEach((p) => tPrint(p.id + "  " + p.tagline)),
    skills: () => Object.entries(LAB.skills).forEach(([k, v]) => tPrint(k + ": " + v.join(", "))),
    github: () => tLink(LAB.github, LAB.github),
    linkedin: () => tLink(LAB.linkedin, LAB.linkedin),
    resume: () => tLink("Download resume", LAB.resume),
    contact: () => LAB.email ? tPrint("Email: " + LAB.email) : tPrint("Message me on LinkedIn: " + LAB.linkedin),
    twin: () => { tPrint("Opening my digital twin..."); openTwin(); },
    clear: () => { tOut.textContent = ""; },
  };
  const runCmd = (raw) => {
    const v = raw.trim().toLowerCase(); if (!v) return;
    tPrint("$ " + raw.trim(), "k");
    const m = v.match(/^open\\s+(.+)$/);
    if (m) { const p = LAB.projects.find((x) => x.id === m[1] || x.title.toLowerCase() === m[1]); if (p) { openCS(p.id); } else tPrint("No project called " + m[1] + ". Try: projects"); return; }
    if (CMDS[v]) CMDS[v](); else tPrint("Command not found: " + v + ". Try: help");
  };
  $("#termForm").onsubmit = (e) => { e.preventDefault(); const v = tIn.value; tIn.value = ""; runCmd(v); };
  tPrint("Welcome. Type help to start.", "c");

  // ---- lab: case-study modal ----
  const csEl = $("#cs"), csCard = $("#csCard"); let csFrom = null;
  const mk = (tag, txt, cls) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; };
  function openCS(id) {
    const p = LAB.projects.find((x) => x.id === id); if (!p) return;
    csFrom = document.activeElement; csCard.textContent = "";
    const x = mk("button", "×", "cs-x"); x.type = "button"; x.setAttribute("aria-label", "Close case study"); x.onclick = closeCS; csCard.appendChild(x);
    csCard.appendChild(mk("span", p.categories[0], "kicker")); csCard.appendChild(mk("h3", p.title)); csCard.appendChild(mk("p", p.tagline));
    const sec = (h, body) => { if (!body) return; csCard.appendChild(mk("h4", h)); csCard.appendChild(mk("p", body)); };
    sec("The problem", p.problem); sec("How it works", p.design);
    csCard.appendChild(mk("h4", "Measured results"));
    p.highlights.forEach((h) => { const r = mk("div", "", "cs-hl"); r.appendChild(mk("b", h.metric)); r.appendChild(mk("span", h.text)); csCard.appendChild(r); });
    csCard.appendChild(mk("h4", "Stack")); csCard.appendChild(mk("p", p.stack.join(" · ")));
    csCard.appendChild(mk("h4", "How it was measured"));
    csCard.appendChild(mk("p", p.simulated ? "On generated test data, not production traffic." + (p.limits ? " " + p.limits : "") : "Measured on the real system." + (p.limits ? " " + p.limits : "")));
    if (p.url) { csCard.appendChild(mk("h4", "Code")); const a = mk("a", "View on GitHub ↗", "link"); a.href = p.url; a.target = "_blank"; a.rel = "noopener"; csCard.appendChild(a); }
    csEl.hidden = false; document.body.style.overflow = "hidden"; x.focus();
  }
  function closeCS() { csEl.hidden = true; document.body.style.overflow = ""; if (csFrom && csFrom.focus) csFrom.focus(); }
  $$("[data-cs]").forEach((b) => b.addEventListener("click", () => openCS(b.dataset.cs)));
  csEl.addEventListener("click", (e) => { if (e.target === csEl) closeCS(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !csEl.hidden) closeCS(); });

  // ---- lab: request path simulator (an illustrative model, not a benchmark) ----
  (function () {
    const cv = $("#simCv"); if (!cv) return; const cx = cv.getContext("2d");
    const sRps = $("#sRps"), sHit = $("#sHit"), sSrv = $("#sSrv"), sPol = $("#sPol");
    const CAP = 150, QMAX = 30; // req/s per server, queue limit
    let servers = [], parts = [], acc = 0, rr = 0, lat = [], served = 0, dropped = 0, total = 0, last = performance.now(), winT = last, shown = { tp: 0, p50: 0, p99: 0, err: 0 };
    const reset = () => { servers = Array.from({ length: +sSrv.value }, () => ({ q: [], busy: 0 })); rr = 0; };
    const bind = () => { $("#oRps").textContent = sRps.value; $("#oHit").textContent = sHit.value + "%"; $("#oSrv").textContent = sSrv.value; };
    [sRps, sHit].forEach((el) => el.addEventListener("input", bind)); sSrv.addEventListener("input", () => { bind(); reset(); }); bind(); reset();
    const pick = () => { const pol = sPol.value; if (pol === "rr") return servers[rr++ % servers.length]; if (pol === "rnd") return servers[Math.floor(Math.random() * servers.length)]; return servers.reduce((a, b) => (b.q.length + (b.busy > 0 ? 1 : 0) < a.q.length + (a.busy > 0 ? 1 : 0) ? b : a)); };
    const pct = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
    function step(dt, now) {
      acc += +sRps.value * dt;
      while (acc >= 1) {
        acc -= 1; total++;
        if (Math.random() * 100 < +sHit.value) { served++; lat.push(2 + Math.random() * 2); parts.push({ t: 0, to: -1 }); }
        else { const sv = pick(); if (sv.q.length >= QMAX) { dropped++; parts.push({ t: 0, to: -2 }); } else { sv.q.push(now); parts.push({ t: 0, to: servers.indexOf(sv) }); } }
      }
      servers.forEach((sv) => {
        sv.busy -= dt;
        while (sv.busy <= 0 && sv.q.length) { const t0 = sv.q.shift(); sv.busy += 1 / CAP * (0.7 + Math.random() * 0.6); served++; lat.push((now - t0) * 1000 + 7); }
        if (!sv.q.length && sv.busy < 0) sv.busy = 0;
      });
      parts.forEach((p) => (p.t += dt * 3)); parts = parts.filter((p) => p.t < 1).slice(-60);
    }
    function draw() {
      const W = cv.width, H = cv.height; cx.clearRect(0, 0, W, H);
      const n = servers.length, cxX = 150, svX = 560;
      cx.font = "12px sans-serif"; cx.fillStyle = "#a3a0b8"; cx.fillText("clients", 18, 16); cx.fillText("cache", cxX - 14, 16); cx.fillText("servers", svX - 10, 16);
      cx.fillStyle = "#22d3ee"; cx.fillRect(40, H / 2 - 20, 24, 40); cx.fillStyle = "#a78bfa"; cx.fillRect(cxX - 14, H / 2 - 24, 28, 48);
      const ys = servers.map((_, i) => 34 + (i + 0.5) * ((H - 44) / n));
      servers.forEach((sv, i) => { const fill = Math.min(1, sv.q.length / QMAX); cx.strokeStyle = "rgba(255,255,255,.12)"; cx.beginPath(); cx.moveTo(cxX + 14, H / 2); cx.lineTo(svX, ys[i]); cx.stroke();
        cx.fillStyle = "rgba(255,255,255,.08)"; cx.fillRect(svX, ys[i] - 9, 100, 18); cx.fillStyle = fill > 0.8 ? "#ff7a6b" : fill > 0.4 ? "#fbbf24" : "#34d399"; cx.fillRect(svX, ys[i] - 9, 100 * Math.max(0.04, fill), 18); });
      parts.forEach((p) => { if (p.to === -1) { cx.fillStyle = "#a78bfa"; const x = 64 + (cxX - 64) * Math.min(1, p.t * 2); cx.fillRect(x, H / 2 - 2, 4, 4); }
        else if (p.to === -2) { cx.fillStyle = "#ff7a6b"; cx.fillRect(cxX + 20 + p.t * 20, H / 2 + p.t * 40, 4, 4); }
        else { cx.fillStyle = "#22d3ee"; const f = p.t, x = f < 0.4 ? 64 + (cxX - 64) * (f / 0.4) : cxX + 14 + (svX - cxX - 14) * ((f - 0.4) / 0.6), y = f < 0.4 ? H / 2 : H / 2 + (ys[p.to] - H / 2) * ((f - 0.4) / 0.6); cx.fillRect(x, y - 2, 4, 4); } });
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!document.hidden) { step(dt, now / 1000); draw(); }
      if (now - winT > 1000) { const w = (now - winT) / 1000; shown = { tp: served / w, p50: pct(lat, 0.5), p99: pct(lat, 0.99), err: total ? dropped / total * 100 : 0 }; served = 0; dropped = 0; total = 0; lat = []; winT = now;
        $("#mTp").textContent = Math.round(shown.tp); $("#mP50").textContent = Math.round(shown.p50); $("#mP99").textContent = Math.round(shown.p99); $("#mErr").textContent = shown.err.toFixed(1) + "%"; $("#mErrBox").className = shown.err > 1 ? "bad" : ""; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  // ---- live GitHub refresh: picks up pushes and new repos since the last build ----
  const known = new Set(${JSON.stringify(github.repos.map((r) => r.name))});
  fetch("https://api.github.com/users/${esc(profile.githubUser)}/repos?per_page=100&sort=pushed")
    .then((r) => r.ok ? r.json() : Promise.reject())
    .then((repos) => {
      const byName = Object.fromEntries(repos.map((r) => [r.name, r]));
      $$("[data-repo]").forEach((el) => { const r = byName[el.dataset.repo]; const w = el.querySelector("[data-pushed]"); if (r && w) w.dataset.pushed = r.pushed_at; });
      repos.filter((r) => !r.fork && !r.archived && !known.has(r.name) && r.name.toLowerCase() !== "${esc(profile.githubUser.toLowerCase())}.github.io").slice(0, 6).forEach((r) => {
        const a = document.createElement("a"); a.className = "repo"; a.href = r.html_url; a.target = "_blank"; a.rel = "noopener";
        a.innerHTML = "<strong></strong><span></span><small></small>";
        a.querySelector("strong").textContent = r.name + " · new";
        a.querySelector("span").textContent = r.description || "Just pushed";
        a.querySelector("small").textContent = (r.language || "") + " · " + ago(r.pushed_at);
        $("#repos").prepend(a);
      });
      relabel();
    }).catch(() => {});
}
</script>
</body>
</html>`;

await writeFile(new URL("index.html", dist), html);
await writeFile(new URL("404.html", dist), html.replace('<header class="hero" id="top">', '<header class="hero" id="top"><p style="position:absolute;top:90px;left:0;right:0;text-align:center;color:#a3a0b8;z-index:2">That page does not exist, so here is the home page.</p>'));
await writeFile(new URL("robots.txt", dist), `User-agent: *\nAllow: /\nSitemap: ${profile.siteUrl}sitemap.xml\n`);
await writeFile(new URL("sitemap.xml", dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(profile.siteUrl)}</loc><lastmod>${builtAt.toISOString().slice(0, 10)}</lastmod></url></urlset>\n`);
await writeFile(new URL(".nojekyll", dist), "");
const size = (await stat(new URL("index.html", dist))).size;
console.log(`Built dist/index.html (${(size / 1024).toFixed(1)} KB): ${cards.length} project cards, ${moreRepos.length} repo tiles, ${(profile.timeline || []).length} timeline stops, resume ${hasResume ? "included" : "not found in public/"}`);
