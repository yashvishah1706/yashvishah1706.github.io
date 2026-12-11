"use client";
// Bottom pill menu with labels; the current page is highlighted in blue.
import { Icons } from "@/components/icons";
import { P } from "@/lib/site";
import { cn } from "@/lib/utils";
import { FileText, Home, Layers, MessageSquare, Milestone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/", label: "Home", icon: Home },
  { href: "/projects/", label: "Work", icon: Layers },
  { href: "/journey/", label: "Journey", icon: Milestone },
  { href: "/ask/", label: "Twin", icon: MessageSquare },
];

export default function Nav() {
  const path = (usePathname() || "/").replace(/\/+$/, "") || "/";
  const active = (href: string) => {
    const h = href.replace(/\/+$/, "") || "/";
    return h === "/" ? path === "/" : path === h || path.startsWith(h + "/");
  };
  const ext = [
    { href: P.links.github, label: "GitHub", icon: Icons.github },
    { href: P.links.linkedin, label: "LinkedIn", icon: Icons.linkedin },
    ...(P.hasResume ? [{ href: `/${P.links.resume}`, label: "Resume", icon: FileText }] : []),
  ];
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-3 pointer-events-none">
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border bg-[#0c1018]/85 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl">
        {pages.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            aria-current={active(p.href) ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-full px-3 sm:px-4 text-sm transition-colors",
              active(p.href) ? "bg-primary text-white" : "text-foreground/70 hover:text-foreground hover:bg-white/[0.05]"
            )}
          >
            <p.icon className="size-4" />
            <span className="hidden min-[420px]:inline">{p.label}</span>
          </Link>
        ))}
        <span className="mx-1 h-6 w-px bg-border" aria-hidden />
        {ext.map((e) => (
          <a
            key={e.label}
            href={e.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={e.label}
            className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm text-foreground/70 hover:text-foreground hover:bg-white/[0.05] transition-colors"
          >
            <e.icon className="size-4" />
            <span className="hidden md:inline">{e.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
