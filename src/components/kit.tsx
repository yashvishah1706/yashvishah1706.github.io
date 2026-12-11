// Small shared pieces for the dark "Elevate" design.
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function Eyebrow({ children, className, tone = "blue" }: { children: ReactNode; className?: string; tone?: "blue" | "green" | "muted" }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      {tone === "blue" && <span className="h-px w-8 bg-[var(--blue)]" aria-hidden />}
      <span className={cn("eyebrow", tone === "blue" ? "text-[var(--blue)]" : tone === "green" ? "text-[var(--green)]" : "text-muted-foreground")}>{children}</span>
    </div>
  );
}

export function SectionHead({ eyebrow, title, text, link }: { eyebrow: string; title: string; text?: string; link?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-4 max-w-3xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="text-4xl sm:text-5xl font-medium leading-[1.05] text-balance">{title}</h2>
        {text && <p className="text-muted-foreground text-pretty">{text}</p>}
      </div>
      {link && (
        <Link href={link.href} className="eyebrow inline-flex items-center gap-2 text-foreground/80 hover:text-foreground whitespace-nowrap">
          {link.label} <ArrowRight className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("chip rounded-md border bg-white/[0.03] px-2 py-1 text-foreground/75", className)}>{children}</span>;
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border bg-card backdrop-blur-[2px]", className)}>{children}</div>;
}

export const btnPrimary =
  "inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-white hover:bg-[#4d68f5] transition-colors";
export const btnGhost =
  "inline-flex h-11 items-center gap-2 rounded-full border bg-white/[0.02] px-5 text-sm font-medium text-foreground/90 hover:bg-white/[0.06] transition-colors";
export const btnOutline =
  "eyebrow inline-flex h-11 items-center gap-3 rounded-full border border-white/40 px-5 tracking-[0.18em] text-foreground hover:bg-white/[0.06] transition-colors";
