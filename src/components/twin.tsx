"use client";
// Digital twin: retrieval over verified facts from data/*.json. No language model, no network, no API key.
// Matching logic is carried over unchanged from the previous version of the site.
import { useCallback, useEffect, useRef, useState } from "react";
import { SITE, initials, P, type TwinEntry, type TwinLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ACCENT } from "@/lib/colors";
import { MessageCircle, Send, X } from "lucide-react";

const TW = SITE.twin;
const STOP = new Set("a an the is are do does did you your i me my of to in on for with and or can could would please it this that any some be am at as by from if so just".split(" "));
const stem = (w: string) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
const words = (x: string) => x.toLowerCase().match(/[a-z0-9+#]+/g) || [];
const qtok = (x: string) => words(x).filter((w) => !STOP.has(w)).map(stem);
const plain = (x: string) => " " + words(x).join(" ") + " ";

type Indexed = TwinEntry & { keyset: Set<string>; multi: string[]; nq: string };
const KB: Indexed[] = TW.kb.map((e) => ({
  ...e,
  keyset: new Set(e.keys.flatMap((k) => words(k)).map(stem)),
  multi: e.keys.filter((k) => k.indexOf(" ") > 0).map((k) => " " + words(k).join(" ") + " "),
  nq: plain(e.q),
}));
const DEF = ["What projects are you most proud of?", "What are your skills?", "Are you available for opportunities?", "How can I reach you?"];
const LIN = TW.linkedin ? [TW.linkedin] : [];

type Reply = { text: string; links?: TwinLink[]; follow?: string[]; nq?: string };

function answer(raw: string): Reply {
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

type Msg = { who: "me" | "bot"; text: string; links?: TwinLink[]; chips?: string[] };

export const OPEN_TWIN = "open-twin";
export function openTwin(q?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_TWIN, { detail: q }));
}

export default function Twin() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const body = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);

  const ask = useCallback((raw: string) => {
    const q = (raw || "").trim();
    if (!q || busy.current) return;
    busy.current = true;
    setMsgs((m) => [...m.map((x) => ({ ...x, chips: undefined })), { who: "me", text: q }]);
    setTyping(true);
    const r = answer(q);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      const mine = plain(q);
      const seen = r.nq || "";
      const follow = (r.follow && r.follow.length ? r.follow : DEF).filter((f) => plain(f) !== mine && plain(f) !== seen).slice(0, 3);
      setTyping(false);
      setMsgs((m) => [...m, { who: "bot", text: r.text, links: r.links, chips: follow }]);
      busy.current = false;
    }, reduce ? 0 : 450 + Math.min(500, r.text.length));
  }, []);

  const show = useCallback(
    (q?: string) => {
      setOpen(true);
      setMsgs((m) => (m.length ? m : [{ who: "bot", text: TW.intro, chips: TW.starters }]));
      if (q) setTimeout(() => ask(q), 50);
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
    },
    [ask]
  );
  const hide = useCallback(() => {
    setOpen(false);
    fabRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => show((e as CustomEvent<string | undefined>).detail);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener(OPEN_TWIN, onOpen);
    window.addEventListener("keydown", onKey);
    // Deep link: yashvishah1706.github.io/#twin opens the chat.
    const t = location.hash === "#twin" ? setTimeout(() => show(), 0) : undefined;
    return () => {
      window.removeEventListener(OPEN_TWIN, onOpen);
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [show]);

  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label={`Chat with ${P.name}'s digital twin`}
          className="fixed z-40 inset-x-2 bottom-2 h-[min(84svh,640px)] sm:inset-x-auto sm:right-5 sm:bottom-24 sm:w-[400px] flex flex-col rounded-2xl border bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200"
        >
          <header className="flex items-center gap-3 border-b px-4 py-3">
            <div className="relative size-9 grid place-items-center rounded-full bg-linear-to-br from-indigo-500 via-violet-500 to-sky-500 text-white text-xs font-semibold">
              {initials(P.name)}
              <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-emerald-500 ring-2 ring-card" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold">{P.name.split(" ")[0]}&apos;s digital twin</div>
              <div className="text-[11px] text-muted-foreground">Answers only from verified facts on this site</div>
            </div>
            <button type="button" onClick={hide} aria-label="Close chat" className="size-8 grid place-items-center rounded-lg hover:bg-muted">
              <X className="size-4" />
            </button>
          </header>
          <div ref={body} className="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={cn("flex flex-col gap-2", m.who === "me" ? "items-end" : "items-start")}>
                <div
                  className={cn(
                    "max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    m.who === "me" ? `${ACCENT.pill} rounded-br-md` : "bg-muted rounded-bl-md"
                  )}
                >
                  {m.text}
                </div>
                {m.links && m.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.links.map((l) => (
                      <a key={l.url} href={l.url} target={/^https?:/.test(l.url) ? "_blank" : undefined} rel="noopener noreferrer" className="rounded-full border px-2.5 py-1 text-xs font-medium hover:bg-muted">
                        {l.label} ↗
                      </a>
                    ))}
                  </div>
                )}
                {m.chips && m.chips.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.chips.map((c) => (
                      <button key={c} type="button" onClick={() => ask(c)} className="rounded-full border bg-background px-2.5 py-1 text-xs hover:bg-muted text-left">
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {typing && (
              <div className="flex">
                <div className="rounded-2xl rounded-bl-md bg-muted px-3.5 py-3 flex gap-1" aria-label="Typing">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: `${i * 0.12}s` }} />
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-1.5 overflow-x-auto border-t px-3 pt-2.5 pb-1">
            {TW.pills.map((p) => (
              <button key={p.label} type="button" onClick={() => ask(p.q)} className="flex-none rounded-full border px-2.5 py-1 text-xs font-medium hover:bg-muted">
                {p.label}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              const v = input;
              setInput("");
              ask(v);
            }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about my work, skills or projects"
              aria-label="Your question"
              className="h-10 flex-1 rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button type="submit" aria-label="Send" className={`size-10 grid place-items-center rounded-lg ${ACCENT.solid}`}>
              <Send className="size-4" />
            </button>
          </form>
        </section>
      )}
      <button
        ref={fabRef}
        type="button"
        onClick={() => (open ? hide() : show())}
        aria-expanded={open}
        aria-label={open ? "Close digital twin chat" : "Ask my digital twin"}
        className={cn(
          "fixed z-40 right-4 bottom-20 sm:right-5 sm:bottom-5 h-12 rounded-full border bg-card/95 backdrop-blur shadow-lg pl-1.5 pr-4 items-center gap-2 text-sm font-medium hover:-translate-y-0.5 transition-transform",
          open ? "hidden sm:flex" : "flex"
        )}
      >
        <span className="relative size-9 grid place-items-center rounded-full bg-linear-to-br from-indigo-500 via-violet-500 to-sky-500 text-white text-xs font-semibold">
          {open ? <X className="size-4" /> : <MessageCircle className="size-4" />}
          {!open && <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-emerald-500 ring-2 ring-card" />}
        </span>
        <span className="hidden sm:inline">{open ? "Close" : "Ask my digital twin"}</span>
      </button>
    </>
  );
}
