import BlurFade from "@/components/magicui/blur-fade";
import BlurFadeText from "@/components/magicui/blur-fade-text";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Icons } from "@/components/icons";
import SectionHeader from "@/components/section-header";
import WorkSection from "@/components/section/work-section";
import JourneySection from "@/components/section/journey-section";
import ProjectsSection from "@/components/section/projects-section";
import GithubSection from "@/components/section/github-section";
import TwinButton from "@/components/twin-button";
import { P, initials } from "@/lib/site";
import { ACCENT, indexTone } from "@/lib/colors";
import { ArrowUpRight, Award, FileText, GraduationCap, Trophy } from "lucide-react";

const D = 0.04;

// Six-column grid on wide screens, so the last row of skill cards always reaches the right edge.
function skillSpan(i: number, n: number) {
  if (n % 3 === 2 && i >= n - 2) return "lg:col-span-3";
  if (n % 3 === 1 && i === n - 1) return "lg:col-span-6";
  return "lg:col-span-2";
}

export default function Page() {
  return (
    <main className="min-h-dvh flex flex-col gap-28 relative">
      {/* Hero: intro on the left, avatar and key numbers on the right */}
      <section id="hero" className="relative">
        <div aria-hidden className="pointer-events-none absolute -inset-x-24 -top-24 h-[480px] -z-10 bg-[radial-gradient(ellipse_at_25%_30%,rgba(99,102,241,0.16),transparent_60%),radial-gradient(ellipse_at_85%_25%,rgba(139,92,246,0.14),transparent_55%)] blur-2xl" />
        <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-center">
          <div className="flex flex-col gap-4">
            <BlurFade delay={D}>
              <div className="inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground w-fit">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                {P.status}
              </div>
            </BlurFade>
            <BlurFadeText
              delay={D * 2}
              className="text-5xl font-semibold tracking-[0.02em] [word-spacing:0.08em] sm:text-6xl xl:text-7xl"
              yOffset={8}
              text={P.name.toUpperCase()}
            />
            <BlurFadeText delay={D * 3} className={`text-lg md:text-xl font-medium ${ACCENT.text}`} text={P.headline} />
            <BlurFade delay={D * 4}>
              <p className="mt-2 text-pretty text-lg leading-relaxed text-muted-foreground">{P.pitch}</p>
            </BlurFade>
            <BlurFade delay={D * 5}>
              <div className="mt-2 flex flex-wrap gap-2">
                <TwinButton />
                <a href={P.links.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted transition-colors">
                  <Icons.linkedin className="size-4" /> LinkedIn
                </a>
                <a href={P.links.github} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted transition-colors">
                  <Icons.github className="size-4" /> GitHub
                </a>
                {P.hasResume && (
                  <a href={`/${P.links.resume}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted transition-colors">
                    <FileText className="size-4" /> Resume
                  </a>
                )}
              </div>
            </BlurFade>
          </div>
          <div className="flex flex-col items-center gap-6">
            <BlurFade delay={D}>
              <Avatar className="size-28 md:size-36 border rounded-full shadow-xl shadow-indigo-500/20 ring-4 ring-background">
                {P.photo && <AvatarImage alt={P.name} src={`/${P.photo}`} className="object-cover" />}
                <AvatarFallback className="text-3xl md:text-4xl font-semibold tracking-tight bg-linear-to-br from-indigo-500 via-violet-500 to-sky-500 text-white">{initials(P.name)}</AvatarFallback>
              </Avatar>
            </BlurFade>
            <div id="stats" aria-label="Highlights" className="grid w-full grid-cols-2 gap-3">
              {P.stats.map((s, i) => (
                <BlurFade key={s.label} delay={D * 6 + i * 0.05}>
                  <div className={`h-full rounded-2xl border p-5 ${indexTone(i).soft}`}>
                    <div className={`text-3xl font-semibold tracking-tight tabular-nums ${indexTone(i).text}`}>{s.value}</div>
                    <div className="mt-1.5 text-sm leading-snug text-muted-foreground">{s.label}</div>
                  </div>
                </BlurFade>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Experience and education */}
      <section id="work" className="band flex flex-col gap-y-10">
        <BlurFade delay={D * 7}>
          <SectionHeader pill="Experience" title="Where I've worked and studied" />
        </BlurFade>
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <BlurFade delay={D * 8}>
            <WorkSection />
          </BlurFade>
          <div id="education" className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Education</h3>
        <div className="grid gap-3">
            {P.education.map((e, i) => (
              <BlurFade key={e.school} delay={D * 10 + i * 0.05}>
                <div className="h-full rounded-2xl border bg-card p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className={`size-10 flex-none grid place-items-center rounded-full border ${indexTone(i + 4).soft} ${indexTone(i + 4).ring}`}>
                      <GraduationCap className={`size-5 ${indexTone(i + 4).text}`} />
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">{e.dates}</span>
                  </div>
                  <div className="font-semibold leading-snug">{e.school}</div>
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    {e.degree}
                    <br />
                    <span className={`font-medium ${indexTone(i + 4).text}`}>{e.detail}</span>
                  </div>
                </div>
              </BlurFade>
            ))}
          </div>
            </div>
        </div>
      </section>

      {/* Skills */}
      <section id="skills" className="flex flex-col gap-y-10">
        <BlurFade delay={D * 11}>
          <SectionHeader pill="Skills" title="What I work with" />
        </BlurFade>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {Object.entries(P.skills).map(([group, items], gi, all) => (
            <BlurFade key={group} delay={D * 12 + gi * 0.04} className={`h-full ${skillSpan(gi, all.length)}`}>
              <div className="h-full rounded-2xl border bg-card p-5 flex flex-col gap-3">
                <div className="text-sm font-semibold flex items-center gap-2">
                  <span className={`size-2.5 rounded-full ${indexTone(gi).dot}`} />
                  {group}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((s) => (
                    <span key={s} className={`border rounded-lg h-7 px-3 flex items-center text-sm ${indexTone(gi).soft}`}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </BlurFade>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section id="projects" className="band">
        <BlurFade delay={D * 13}>
          <ProjectsSection />
        </BlurFade>
      </section>

      {/* Journey */}
      <section id="journey">
        <BlurFade delay={D * 14}>
          <JourneySection />
        </BlurFade>
      </section>

      {/* GitHub, auto-updated */}
      <section id="github" className="band">
        <BlurFade delay={D * 15}>
          <GithubSection />
        </BlurFade>
      </section>

      {/* Open source, recognition, certifications */}
      <section id="recognition" className="flex flex-col gap-y-8">
        <SectionHeader pill="Beyond the code" title="Open source and recognition" />
        <div className="grid gap-3 sm:grid-cols-2">
          {P.openSource.map((o) => (
            <a key={o.name} href={o.url} target="_blank" rel="noopener noreferrer" className="group rounded-xl border p-5 hover:ring-2 hover:ring-muted transition-all">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  <Icons.github className={`size-4 ${ACCENT.text}`} /> {o.name}
                </div>
                <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
              </div>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{o.text}</p>
              <Badge variant="outline" className="mt-3 text-[11px] text-emerald-700 dark:text-emerald-400 border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10">Open source</Badge>
            </a>
          ))}
          {P.achievements.map((a) => (
            <div key={a.title} className="rounded-xl border p-5">
              <div className="flex items-center gap-2 font-semibold">
                <Trophy className="size-4 text-amber-500" /> {a.title}
              </div>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{a.text}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <Award className="size-4 text-amber-500" /> Certifications
          </h3>
          <div className="flex flex-wrap gap-2">
            {P.certifications.map((c) => (
              <a key={c.name} href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border h-8 px-3 text-sm hover:bg-muted transition-colors">
                {c.name}
                <ArrowUpRight className="size-3.5 text-muted-foreground" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact">
        <div className="border rounded-xl p-10 relative bg-linear-to-b from-indigo-50/80 to-transparent dark:from-indigo-500/10">
          <div className={`absolute -top-4 z-10 rounded-xl px-4 py-1 left-1/2 -translate-x-1/2 ${ACCENT.pill}`}>
            <span className="text-sm font-medium">Contact</span>
          </div>
          <div className="relative flex flex-col items-center gap-4 text-center">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl">Let&apos;s talk</h2>
            <p className="mx-auto max-w-lg text-muted-foreground text-balance">
              I&apos;m {P.status.charAt(0).toLowerCase() + P.status.slice(1)}. The quickest way to reach me is a message on LinkedIn, or ask my digital twin anything first.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <a href={P.links.linkedin} target="_blank" rel="noopener noreferrer" className={`inline-flex h-10 items-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors ${ACCENT.solid}`}>
                <Icons.linkedin className="size-4" /> Message me on LinkedIn
              </a>
              {P.email && (
                <a href={`mailto:${P.email}`} className="inline-flex h-10 items-center gap-2 rounded-lg border px-5 text-sm font-medium hover:bg-muted transition-colors">
                  <Icons.email className="size-4" /> Email
                </a>
              )}
              <TwinButton size="lg" />
            </div>
          </div>
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground">
          This site rebuilds itself every day from my GitHub. Every number on it comes from a run I measured.
        </p>
      </section>
    </main>
  );
}
