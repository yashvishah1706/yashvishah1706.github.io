// Typed access to src/generated/site.json, which scripts/prepare.mjs builds from data/*.json.
import raw from "@/generated/site.json";

export type Highlight = { metric: string; text: string };
export type RepoInfo = { name: string; url: string; homepage: string; stars: number; pushedAt: string };
export type Card = {
  id: string;
  title: string;
  tagline: string;
  categories: string[];
  stack: string[];
  highlights: Highlight[];
  featured?: boolean;
  simulated?: boolean;
  auto?: boolean;
  problem?: string;
  design?: string;
  limits?: string;
  leadLabel?: string;
  leadSub?: string;
  leadNote?: string;
  challenge?: string;
  built?: string;
  result?: string;
  repo: RepoInfo | null;
};
export type MiniRepo = { name: string; url: string; description: string; language: string; stars: number; pushedAt: string };
export type TwinLink = { label: string; url: string };
export type TwinEntry = {
  id: string;
  q: string;
  keys: string[];
  phrases?: string[];
  text: string;
  follow: string[];
  links: TwinLink[];
};
export type TwinTech = { name: string; names: string[]; text: string; links: TwinLink[]; follow: string[] };

type Profile = {
  name: string;
  githubUser: string;
  siteUrl: string;
  headline: string;
  status: string;
  pitch: string;
  email: string;
  hasResume: boolean;
  photo: string | null;
  photoCard: string | null;
  links: { github: string; linkedin: string; resume: string };
  stats: { value: string; label: string }[];
  experience: { role: string; org: string; dates: string; points: string[] }[];
  education: { degree: string; school: string; dates: string; detail: string }[];
  openSource: { name: string; url: string; text: string }[];
  achievements: { title: string; text: string }[];
  skills: Record<string, string[]>;
  certifications: { name: string; url: string }[];
  timeline: { year: string; date: string; title: string; org: string; tag: string; text?: string; exp?: number }[];
  roles: string[];
};

export type Site = {
  generatedAt: string;
  githubFetchedAt: string | null;
  profile: Profile;
  cards: Card[];
  categories: string[];
  moreRepos: MiniRepo[];
  usedRepos: string[];
  hiddenRepos: string[];
  langs: { name: string; pct: number }[];
  repoCount: number;
  twin: {
    intro: string;
    starters: string[];
    pills: { label: string; q: string }[];
    kb: TwinEntry[];
    techs: TwinTech[];
    linkedin: TwinLink;
  };
};

export const SITE = raw as unknown as Site;
export const P = SITE.profile;

export function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function ago(iso: string, now = Date.now()) {
  const d = (now - new Date(iso).getTime()) / 864e5;
  if (d < 1) return "today";
  if (d < 2) return "yesterday";
  if (d < 30) return `${Math.floor(d)} days ago`;
  if (d < 365) return `${Math.floor(d / 30)} mo ago`;
  return `${Math.floor(d / 365)} yr ago`;
}
