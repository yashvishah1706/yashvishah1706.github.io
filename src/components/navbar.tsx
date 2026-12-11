import { Dock, DockIcon } from "@/components/magicui/dock";
import { ModeToggle } from "@/components/mode-toggle";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipArrow, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Icons } from "@/components/icons";
import { P } from "@/lib/site";
import { FileText, FolderGit2, HomeIcon, Milestone, type LucideIcon } from "lucide-react";
import type { ComponentType } from "react";

type Item = { href: string; label: string; icon: LucideIcon | ComponentType<{ className?: string }> };

const sections: Item[] = [
  { href: "#hero", label: "Home", icon: HomeIcon },
  { href: "#projects", label: "Projects", icon: FolderGit2 },
  { href: "#journey", label: "Journey", icon: Milestone },
];
const social: Item[] = [
  { href: P.links.github, label: "GitHub", icon: Icons.github },
  { href: P.links.linkedin, label: "LinkedIn", icon: Icons.linkedin },
  ...(P.hasResume ? [{ href: `/${P.links.resume}`, label: "Resume", icon: FileText }] : []),
];

const tip =
  "rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)]";
const iconCls =
  "rounded-3xl cursor-pointer size-full bg-background p-0 text-muted-foreground hover:text-foreground hover:bg-muted border border-border transition-colors";

function Entry({ item }: { item: Item }) {
  const external = /^https?:|\.pdf$/.test(item.href);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <a href={item.href} aria-label={item.label} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
          <DockIcon className={iconCls}>
            <item.icon className="size-full rounded-sm overflow-hidden object-contain" />
          </DockIcon>
        </a>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={8} className={tip}>
        <p>{item.label}</p>
        <TooltipArrow className="fill-primary" />
      </TooltipContent>
    </Tooltip>
  );
}

export default function Navbar() {
  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-4 z-30" aria-label="Site">
      <Dock className="z-50 pointer-events-auto relative h-14 p-2 w-fit mx-auto flex gap-2 border bg-card/90 backdrop-blur-3xl shadow-[0_0_10px_3px] shadow-primary/5">
        {sections.map((i) => (
          <Entry key={i.label} item={i} />
        ))}
        <Separator orientation="vertical" className="h-2/3 m-auto w-px bg-border" />
        {social.map((i) => (
          <Entry key={i.label} item={i} />
        ))}
        <Separator orientation="vertical" className="h-2/3 m-auto w-px bg-border" />
        <Tooltip>
          <TooltipTrigger asChild>
            <DockIcon className={iconCls}>
              <ModeToggle className="size-full cursor-pointer" />
            </DockIcon>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={8} className={tip}>
            <p>Theme</p>
            <TooltipArrow className="fill-primary" />
          </TooltipContent>
        </Tooltip>
      </Dock>
    </nav>
  );
}
