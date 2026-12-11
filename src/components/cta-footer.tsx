import { Icons } from "@/components/icons";
import { btnGhost, btnPrimary } from "@/components/kit";
import { P } from "@/lib/site";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

// Closing banner shown at the bottom of every page.
export default function CtaFooter() {
  return (
    <footer className="relative z-10 mt-28 border-t">
      <div className="mx-auto max-w-6xl px-6 lg:px-10 pt-20 pb-36 grid gap-10 md:grid-cols-[1fr_auto] md:items-end">
        <div className="flex flex-col gap-5">
          <p className="eyebrow text-[var(--green)]">Recent graduate · {P.status}</p>
          <h2 className="text-4xl sm:text-6xl font-medium leading-[1.02] max-w-2xl text-balance">Let&apos;s build something that doesn&apos;t fall over.</h2>
          <p className="max-w-xl text-muted-foreground">
            The fastest way to get to know my work is to interview my digital twin. It answers only from the measured numbers on this site.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/ask/" className={btnPrimary}>
              Interview the twin <ArrowUpRight className="size-4" />
            </Link>
            <a href={P.links.linkedin} target="_blank" rel="noopener noreferrer" className={btnGhost}>
              <Icons.linkedin className="size-4" /> LinkedIn
            </a>
            <a href={P.links.github} target="_blank" rel="noopener noreferrer" className={btnGhost}>
              <Icons.github className="size-4" /> GitHub
            </a>
            {P.email && (
              <a href={`mailto:${P.email}`} className={btnGhost}>
                <Icons.email className="size-4" /> {P.email}
              </a>
            )}
          </div>
        </div>
        <div className="eyebrow text-muted-foreground md:text-right leading-relaxed">
          <p className="text-foreground/80">{P.name}</p>
          <p>Backend · AI/ML · Distributed systems</p>
          <p className="mt-6">Built and measured, not estimated.</p>
        </div>
      </div>
    </footer>
  );
}
