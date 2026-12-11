import { ACCENT } from "@/lib/colors";

export default function SectionHeader({ pill, title, text }: { pill: string; title: string; text?: string }) {
  return (
    <div className="flex flex-col gap-y-4 items-center justify-center">
      <div className="flex items-center w-full">
        <div className="flex-1 h-px bg-linear-to-r from-transparent from-5% via-border via-95% to-transparent" />
        <div className={`z-10 rounded-xl px-4 py-1 ${ACCENT.pill}`}>
          <span className="text-sm font-medium">{pill}</span>
        </div>
        <div className="flex-1 h-px bg-linear-to-l from-transparent from-5% via-border via-95% to-transparent" />
      </div>
      <div className="flex flex-col gap-y-3 items-center justify-center text-center">
        <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">{title}</h2>
        {text && <p className="text-muted-foreground md:text-lg/relaxed text-balance">{text}</p>}
      </div>
    </div>
  );
}
