// One brand accent (indigo) plus a soft color per project category, timeline tag and stat.
export const ACCENT = {
  solid: "bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400",
  text: "text-indigo-600 dark:text-indigo-400",
  pill: "bg-indigo-600 dark:bg-indigo-500 text-white",
};

type Tone = { text: string; soft: string; dot: string; ring: string };
const tone = (c: string): Tone => TONES[c];
const TONES: Record<string, Tone> = {
  indigo: { text: "text-indigo-600 dark:text-indigo-400", soft: "bg-indigo-50 dark:bg-indigo-500/10", dot: "bg-indigo-500", ring: "ring-indigo-500/30 border-indigo-500/40" },
  violet: { text: "text-violet-600 dark:text-violet-400", soft: "bg-violet-50 dark:bg-violet-500/10", dot: "bg-violet-500", ring: "ring-violet-500/30 border-violet-500/40" },
  emerald: { text: "text-emerald-600 dark:text-emerald-400", soft: "bg-emerald-50 dark:bg-emerald-500/10", dot: "bg-emerald-500", ring: "ring-emerald-500/30 border-emerald-500/40" },
  amber: { text: "text-amber-600 dark:text-amber-400", soft: "bg-amber-50 dark:bg-amber-500/10", dot: "bg-amber-500", ring: "ring-amber-500/30 border-amber-500/40" },
  sky: { text: "text-sky-600 dark:text-sky-400", soft: "bg-sky-50 dark:bg-sky-500/10", dot: "bg-sky-500", ring: "ring-sky-500/30 border-sky-500/40" },
  rose: { text: "text-rose-600 dark:text-rose-400", soft: "bg-rose-50 dark:bg-rose-500/10", dot: "bg-rose-500", ring: "ring-rose-500/30 border-rose-500/40" },
  teal: { text: "text-teal-600 dark:text-teal-400", soft: "bg-teal-50 dark:bg-teal-500/10", dot: "bg-teal-500", ring: "ring-teal-500/30 border-teal-500/40" },
};
const ORDER = ["indigo", "violet", "emerald", "amber", "sky", "rose", "teal"];

const CATEGORY: Record<string, string> = {
  "Distributed Systems": "indigo",
  "AI/ML": "violet",
  Backend: "emerald",
  Systems: "amber",
  Cloud: "sky",
  Data: "rose",
  "Full-stack": "teal",
};
const TAG: Record<string, string> = {
  Community: "rose",
  Education: "sky",
  Industry: "emerald",
  Milestone: "amber",
  Research: "violet",
  Now: "indigo",
  Next: "indigo",
  Building: "teal",
};

function hashPick(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ORDER[h % ORDER.length];
}
export const categoryTone = (c: string) => tone(CATEGORY[c] || hashPick(c));
export const tagTone = (t: string) => tone(TAG[t] || hashPick(t));
export const indexTone = (i: number) => tone(ORDER[i % ORDER.length]);

// GitHub's own language colors, so the bar reads like a GitHub profile.
const LANG: Record<string, string> = {
  Python: "#3572A5", TypeScript: "#3178c6", JavaScript: "#f1e05a", Java: "#b07219", Go: "#00ADD8",
  "C++": "#f34b7d", C: "#555555", "C#": "#178600", Kotlin: "#A97BFF", Rust: "#dea584", HTML: "#e34c26",
  CSS: "#563d7c", Shell: "#89e051", "Jupyter Notebook": "#DA5B0B", Dockerfile: "#384d54", HCL: "#844FBA",
  Ruby: "#701516", PHP: "#4F5D95", Swift: "#F05138", Vue: "#41b883", SCSS: "#c6538c", Dart: "#00B4AB",
};
export const langColor = (l: string) => LANG[l] || "#94a3b8";
