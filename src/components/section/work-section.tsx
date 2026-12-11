"use client";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { P } from "@/lib/site";
import { cn } from "@/lib/utils";
import { indexTone } from "@/lib/colors";
import { Briefcase, ChevronDown, FlaskConical } from "lucide-react";

export default function WorkSection() {
  return (
    <Accordion type="multiple" defaultValue={P.experience.map((w) => w.org)} className="w-full grid gap-3">
      {P.experience.map((w, i) => {
        const t = indexTone(i + 1);
        const Icon = /lab|research/i.test(w.org + w.role) ? FlaskConical : Briefcase;
        return (
          <AccordionItem key={w.org} value={w.org} className="w-full border-b-0 grid gap-3 rounded-2xl border bg-card p-5">
            <AccordionTrigger className="hover:no-underline p-0 cursor-pointer rounded-none group [&>svg]:hidden">
              <div className="flex items-center gap-x-3 justify-between w-full text-left">
                <div className="flex items-center gap-x-3 flex-1 min-w-0">
                  <div className={`size-10 flex-none grid place-items-center rounded-full border shadow ring-2 ${t.soft} ${t.ring}`}>
                    <Icon className={`size-5 ${t.text}`} />
                  </div>
                  <div className="flex-1 min-w-0 gap-0.5 flex flex-col">
                    <div className="font-semibold leading-tight flex items-center gap-2">
                      {w.org}
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200",
                          "group-data-[state=open]:rotate-180"
                        )}
                      />
                    </div>
                    <div className="text-sm text-muted-foreground">{w.role}</div>
                  </div>
                </div>
                <div className="text-xs tabular-nums text-muted-foreground text-right flex-none">{w.dates}</div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="p-0 sm:ml-13 text-sm text-muted-foreground">
              <ul className="list-disc pl-4 space-y-1.5 leading-relaxed">
                {w.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
