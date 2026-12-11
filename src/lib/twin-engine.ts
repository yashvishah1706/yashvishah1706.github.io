// Digital twin engine: retrieval over verified facts from data/*.json. No language model, no network, no API key,
// so it can never invent a fact. Matching logic is unchanged from the previous version of the site.
import { SITE, type TwinEntry, type TwinLink } from "@/lib/site";

export const TW = SITE.twin;
const STOP = new Set("a an the is are do does did you your i me my of to in on for with and or can could would please it this that any some be am at as by from if so just".split(" "));
const stem = (w: string) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
const words = (x: string) => x.toLowerCase().match(/[a-z0-9+#]+/g) || [];
const qtok = (x: string) => words(x).filter((w) => !STOP.has(w)).map(stem);
export const plain = (x: string) => " " + words(x).join(" ") + " ";

type Indexed = TwinEntry & { keyset: Set<string>; multi: string[]; nq: string };
const KB: Indexed[] = TW.kb.map((e) => ({
  ...e,
  keyset: new Set(e.keys.flatMap((k) => words(k)).map(stem)),
  multi: e.keys.filter((k) => k.indexOf(" ") > 0).map((k) => " " + words(k).join(" ") + " "),
  nq: plain(e.q),
}));
export const DEF = ["What projects are you most proud of?", "What are your skills?", "Are you available for opportunities?", "How can I reach you?"];
const LIN = TW.linkedin ? [TW.linkedin] : [];

export type Reply = { text: string; links?: TwinLink[]; follow?: string[]; nq?: string };

export function answer(raw: string): Reply {
  const q = raw.trim();
  const pq = plain(q);
  if (/^(hi|hello|hey|yo|hola|good (morning|afternoon|evening))( there)?[!. ]*$/i.test(q))
    return { text: "Hi! Ask me about my projects, skills or experience, or pick a question below.", follow: TW.starters.slice(0, 4) };
  if (/^(thanks|thank you|thx|ty|cheers)/i.test(q))
    return { text: "Anytime. If you'd like to talk to the real me, LinkedIn is the fastest way.", links: LIN, follow: DEF.slice(0, 3) };
  if (/^(bye|goodbye|see you)/i.test(q)) return { text: "Thanks for stopping by.", links: LIN, follow: [] };
  const exact = KB.find((e) => e.nq === pq);
  if (exact) return exact;
  let best: Indexed | null = null;
  let bl = 0;
  KB.forEach((e) =>
    (e.phrases || []).forEach((p) => {
      if (pq.indexOf(" " + p + " ") >= 0 && p.length > bl) {
        best = e;
        bl = p.length;
      }
    })
  );
  if (best) return best;
  const hit = TW.techs.filter((t) => t.names.some((n) => (n === "go" ? /\bGo\b|golang/.test(q) : pq.indexOf(" " + n + " ") >= 0)));
  if (hit.length) {
    const h = hit.slice(0, 2);
    return { text: h.map((t) => t.text).join("\n\n"), links: h.flatMap((t) => t.links).slice(0, 2), follow: h.flatMap((t) => t.follow).concat(DEF).slice(0, 3) };
  }
  const qt = new Set(qtok(q));
  let top: Indexed | null = null;
  let ts = 0;
  KB.forEach((e) => {
    let sc = 0;
    qt.forEach((w) => {
      if (e.keyset.has(w)) sc += 3;
    });
    e.multi.forEach((m) => {
      if (pq.indexOf(m) >= 0) sc += 4;
    });
    sc = sc ? sc - e.keyset.size * 0.01 : 0;
    if (sc > ts) {
      top = e;
      ts = sc;
    }
  });
  if (top && ts >= 2.5) return top;
  if (/^(do you|have you|are you|can you|did you)[^?]*(know|use|used|using|work with|worked with|familiar|experience)/i.test(q)) {
    const sk = KB.find((e) => e.id === "skills");
    return { text: "I don't see that on my verified list, so I won't claim it. Here's what I do work with:\n" + (sk?.text || ""), follow: ["What projects are you most proud of?", "How can I reach you?"] };
  }
  return { text: "I don't have a verified answer for that, and I'd rather not guess. Try one of these, or ask the real me on LinkedIn.", links: LIN, follow: TW.starters.slice(0, 4) };
}

