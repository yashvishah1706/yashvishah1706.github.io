import SectionHeader from "@/components/section-header";
import { Timeline, TimelineConnectItem, TimelineItem } from "@/components/timeline";
import { P } from "@/lib/site";
import { tagTone } from "@/lib/colors";

export default function JourneySection() {
  return (
    <div className="flex min-h-0 flex-col gap-y-8 w-full">
      <SectionHeader pill="My journey" title="The road so far" text="From a community stage in 2013 to building systems that recover on their own." />
      <Timeline>
        {P.timeline.map((t) => {
          const exp = typeof t.exp === "number" ? P.experience[t.exp] : null;
          const now = t.year === "Now";
          const c = tagTone(t.tag);
          return (
            <TimelineItem key={t.title + t.date} className="w-full flex items-start justify-between gap-6 sm:gap-10">
              <TimelineConnectItem className="flex items-start justify-center">
                <div
                  className={
                    "size-12 z-10 shrink-0 grid place-items-center rounded-full border shadow ring-2 ring-border text-[11px] font-semibold tabular-nums " +
                    (now ? "bg-emerald-500 text-white ring-emerald-500/30 border-emerald-500" : `${c.soft} ${c.text} ${c.ring}`)
                  }
                >
                  {t.year}
                </div>
              </TimelineConnectItem>
              <div className="flex flex-1 flex-col justify-start gap-1.5 min-w-0 pt-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className={`rounded-md border px-1.5 py-0.5 font-medium ${c.soft} ${c.text} ${c.ring}`}>{t.tag}</span>
                  <time>{t.date}</time>
                </div>
                <h3 className="font-semibold leading-snug">{t.title}</h3>
                <p className="text-sm text-muted-foreground">{t.org}</p>
                {t.text && <p className="text-sm text-muted-foreground leading-relaxed">{t.text}</p>}
                {exp && <p className="text-sm text-muted-foreground leading-relaxed">{exp.points[0]}</p>}
              </div>
            </TimelineItem>
          );
        })}
      </Timeline>
    </div>
  );
}
