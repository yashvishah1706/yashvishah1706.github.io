import SectionHeader from "@/components/section-header";
import { P } from "@/lib/site";
import { tagTone } from "@/lib/colors";
import { cn } from "@/lib/utils";

// Phone: one column with the line on the left. Wide screens: entries alternate left and right of a center line.
export default function JourneySection() {
  return (
    <div className="flex min-h-0 flex-col gap-y-10 w-full">
      <SectionHeader pill="My journey" title="The road so far" text="From a community stage in 2013 to building systems that recover on their own." />
      <ol className="relative">
        <span aria-hidden className="absolute top-2 bottom-2 left-6 lg:left-1/2 w-px -translate-x-1/2 bg-linear-to-b from-indigo-300 via-violet-300 to-emerald-300 dark:from-indigo-500/50 dark:via-violet-500/50 dark:to-emerald-500/50" />
        {P.timeline.map((t, i) => {
          const exp = typeof t.exp === "number" ? P.experience[t.exp] : null;
          const now = t.year === "Now";
          const c = tagTone(t.tag);
          const right = i % 2 === 1;
          return (
            <li key={t.title + t.date} className={cn("relative grid grid-cols-[3rem_1fr] lg:grid-cols-[1fr_4rem_1fr] gap-x-4 lg:gap-x-0 pb-6 last:pb-0", i > 0 && "lg:-mt-16")}>
              <div className="flex justify-center row-start-1 col-start-1 lg:col-start-2">
                <div
                  className={cn(
                    "size-12 z-10 shrink-0 grid place-items-center rounded-full border shadow ring-4 ring-background text-[11px] font-semibold tabular-nums",
                    now ? "bg-emerald-500 text-white border-emerald-500" : `${c.soft} ${c.text} bg-background`
                  )}
                >
                  {t.year}
                </div>
              </div>
              <div className={cn("row-start-1 col-start-2", right ? "lg:col-start-3" : "lg:col-start-1")}>
                <div className={cn("rounded-2xl border bg-card p-5 flex flex-col gap-1.5", right ? "lg:ml-2" : "lg:mr-2")}>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className={`rounded-md border px-1.5 py-0.5 font-medium ${c.soft} ${c.text} ${c.ring}`}>{t.tag}</span>
                    <time>{t.date}</time>
                  </div>
                  <h3 className="font-semibold leading-snug">{t.title}</h3>
                  <p className="text-sm text-muted-foreground">{t.org}</p>
                  {t.text && <p className="text-sm text-muted-foreground leading-relaxed">{t.text}</p>}
                  {exp && <p className="text-sm text-muted-foreground leading-relaxed">{exp.points[0]}</p>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
