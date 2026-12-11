"use client";
// Full-page "Interview mode" chat with the digital twin.
import { Icons } from "@/components/icons";
import { P, initials } from "@/lib/site";
import { DEF, TW, answer, plain } from "@/lib/twin-engine";
import type { TwinLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ArrowLeft, ArrowUp, ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Msg = { who: "me" | "bot"; text: string; links?: TwinLink[]; chips?: string[] };

export default function TwinChat() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const ask = (raw: string) => {
    const q = (raw || "").trim();
    if (!q || busy.current) return;
    busy.current = true;
    setMsgs((m) => [...m.map((x) => ({ ...x, chips: undefined })), { who: "me", text: q }]);
    setTyping(true);
    const r = answer(q);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      const follow = (r.follow && r.follow.length ? r.follow : DEF).filter((f) => plain(f) !== plain(q) && plain(f) !== (r.nq || "")).slice(0, 3);
      setTyping(false);
      setMsgs((m) => [...m, { who: "bot", text: r.text, links: r.links, chips: follow }]);
      busy.current = false;
    }, reduce ? 0 : 450 + Math.min(500, r.text.length));
  };

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, typing]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b bg-[#07090f]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="eyebrow inline-flex items-center gap-2 rounded-full border px-3 py-2 text-foreground/80 hover:text-foreground">
              <ArrowLeft className="size-3.5" /> Portfolio
            </Link>
            <div>
              <p className="font-display font-medium">{P.name} · Digital twin</p>
              <p className="eyebrow inline-flex items-center gap-1.5 text-[var(--green)]">
                <span className="size-1.5 rounded-full bg-[var(--green)]" /> Online
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <a href={P.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="grid size-10 place-items-center rounded-full border hover:bg-white/[0.05]">
              <Icons.linkedin className="size-4" />
            </a>
            <a href={P.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="grid size-10 place-items-center rounded-full border hover:bg-white/[0.05]">
              <Icons.github className="size-4" />
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl flex-1 px-6 pt-10 pb-56" aria-live="polite">
        {msgs.length === 0 ? (
          <div className="flex flex-col gap-5">
            <p className="eyebrow inline-flex items-center gap-2 text-[var(--blue)]">
              <Sparkles className="size-3.5" /> Interview mode
            </p>
            <h1 className="text-4xl sm:text-5xl font-medium">Ask me anything about the work.</h1>
            <p className="max-w-2xl text-lg text-muted-foreground">
              I answer only from the same measured numbers as the portfolio, so I never guess. Start with one of these, or type your own question.
            </p>
            <div className="mt-2 flex flex-col gap-3">
              {TW.starters.map((s) => (
                <button key={s} type="button" onClick={() => ask(s)} className="group flex items-center justify-between gap-4 rounded-xl border bg-card px-5 py-4 text-left text-foreground/85 hover:border-white/20 hover:bg-white/[0.04] transition-colors">
                  {s}
                  <ArrowUpRight className="size-4 flex-none text-foreground/50 group-hover:text-foreground" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {msgs.map((m, i) => (
              <div key={i} className={cn("flex flex-col gap-2.5", m.who === "me" ? "items-end" : "items-start")}>
                {m.who === "bot" && (
                  <span className="grid size-7 place-items-center rounded-full bg-primary text-[10px] font-semibold text-white">{initials(P.name)}</span>
                )}
                <div
                  className={cn(
                    "max-w-[88%] whitespace-pre-line rounded-2xl px-5 py-3.5 leading-relaxed",
                    m.who === "me" ? "bg-primary text-white rounded-br-md" : "border bg-card text-foreground/90 rounded-tl-md"
                  )}
                >
                  {m.text}
                </div>
                {m.links && m.links.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {m.links.map((l) => (
                      <a key={l.url} href={l.url} target={/^https?:/.test(l.url) ? "_blank" : undefined} rel="noopener noreferrer" className="eyebrow rounded-full border px-3 py-1.5 text-[var(--blue)] hover:text-white">
                        {l.label} ↗
                      </a>
                    ))}
                  </div>
                )}
                {m.chips && m.chips.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {m.chips.map((c) => (
                      <button key={c} type="button" onClick={() => ask(c)} className="rounded-full border bg-white/[0.02] px-3.5 py-1.5 text-sm text-foreground/80 hover:border-white/20 hover:text-foreground">
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {typing && (
              <div className="flex gap-1.5 rounded-2xl border bg-card px-5 py-4 w-fit" aria-label="Typing">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-1.5 animate-bounce rounded-full bg-foreground/50" style={{ animationDelay: `${i * 0.12}s` }} />
                ))}
              </div>
            )}
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="fixed inset-x-0 bottom-20 z-30 px-4">
        <form
          className="mx-auto flex max-w-3xl items-center gap-2 rounded-2xl border bg-[#0c1018]/95 p-2 pl-5 shadow-2xl shadow-black/50 backdrop-blur-xl focus-within:border-[var(--blue)]/60"
          onSubmit={(e) => {
            e.preventDefault();
            const v = input;
            setInput("");
            ask(v);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a project, a stack choice, or how I work…"
            aria-label="Your question"
            className="h-11 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <button type="submit" aria-label="Send question" disabled={!input.trim()} className="grid size-11 place-items-center rounded-xl bg-primary text-white disabled:opacity-40">
            <ArrowUp className="size-4" />
          </button>
        </form>
        <p className="eyebrow mt-2 text-center text-[10px] text-foreground/40">Answers only from verified facts · Ask the real me on LinkedIn</p>
      </div>
    </div>
  );
}
