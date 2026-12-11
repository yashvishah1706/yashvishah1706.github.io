// Turns data/*.json (+ the GitHub snapshot) into src/generated/site.json, which the Next.js site reads at build time.
// Runs automatically before `npm run dev` and `npm run build`. No network access.
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = async (p, fallback) => {
  try { return JSON.parse(await readFile(new URL(p, root), "utf8")); }
  catch (e) { if (fallback !== undefined) return fallback; throw e; }
};

const profile = await read("data/profile.json");
const projects = await read("data/projects.json");
const github = await read("data/github.json", { fetchedAt: null, user: null, repos: [] });
const norm = (s = "") => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// ---------- public/ assets: resume and photo are picked up automatically ----------
let publicFiles = [];
try { publicFiles = (await readdir(new URL("public/", root))).filter((f) => !f.startsWith(".")); } catch { /* no public dir */ }
const hasResume = publicFiles.includes(profile.links.resume);
const photo = ["me.jpg", "me.jpeg", "me.png", "me.webp"].find((f) => publicFiles.includes(f)) || null;
const photoCard = ["me-card.jpg", "me-card.png", "me-card.webp"].find((f) => publicFiles.includes(f)) || photo;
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
  text: "A few I'm proud of:\n" + bullets(topCards.map((c) => `${c.title}: ${leadOf(c)}`)) + "\n\nThese were measured on generated test data, not production traffic.",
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
    text: lines.join("\n"), follow: ["What projects are you most proud of?", "Why does it say test data?", "How can I reach you?"],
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
    if (using.some((c) => c.simulated)) text += "\n\nThese were measured on generated test data.";
  } else {
    text = `${name} is part of my ${group || "toolbox"}, but none of my showcase projects centers on it, so ask me directly for specifics.`;
  }
  if (note) text += "\n\n" + note;
  return { name, names: [name.toLowerCase(), ...((twin.queryAliases || {})[name] || []).map((x) => x.toLowerCase())], text,
    links: using.filter((c) => c.repoData).slice(0, 2).map((c) => ({ label: c.title + " code", url: c.repoData.url })), follow: using.slice(0, 2).map(askAbout) };
}).sort((a, b) => b.name.length - a.name.length);
const twinPayload = { intro: twin.intro, starters: twin.starters, pills: twin.pills, kb, techs, linkedin: lnk.linkedin };

const site = {
  generatedAt: new Date().toISOString(),
  githubFetchedAt: github.fetchedAt,
  profile: { ...profile, hasResume, photo, photoCard },
  cards: cards.map(({ repoData: r, ...p }) => ({ ...p, repo: r ? { name: r.name, url: r.url, homepage: r.homepage || "", stars: r.stars || 0, pushedAt: r.pushedAt } : null })),
  categories,
  moreRepos: moreRepos.map((r) => ({ name: r.name, url: r.url, description: r.description || "", language: r.language || "", stars: r.stars || 0, pushedAt: r.pushedAt })),
  usedRepos: [...used],
  hiddenRepos: [...hidden],
  langs: langs.map(([name, bytes]) => ({ name, pct: Math.round((bytes / langSum) * 1000) / 10 })),
  repoCount: github.user ? github.user.publicRepos : github.repos.length,
  twin: twinPayload,
};
await mkdir(new URL("src/generated/", root), { recursive: true });
await writeFile(new URL("src/generated/site.json", root), JSON.stringify(site, null, 2));
console.log(`Prepared site data: ${site.cards.length} project cards, ${site.moreRepos.length} recent repos, ${site.twin.kb.length} twin answers.`);
