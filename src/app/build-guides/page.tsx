import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { START } from "@/components/home/chrome";
import { DraftChip, GuideChips, GuideTags, VerifiedChip } from "@/components/build-guides/guide-meta";
import { buildGuides, type BuildGuide } from "@/lib/build-guides";

export const metadata: Metadata = {
  title: "Build Guides | kagent",
  description: "Hands-on, step-by-step guides for building with kagent and Agent Substrate.",
};

function GuideCard({ guide, index }: { guide: BuildGuide; index: number }) {
  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-ks-line bg-ks-card p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-400/60 hover:shadow-[0_20px_60px_-15px_rgba(139,92,246,0.4)] md:p-7">
      <div className="mb-5 flex min-h-[26px] items-center justify-between gap-4">
        <span aria-hidden className="font-geistmono text-sm text-violet-300/80">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="flex flex-wrap justify-end gap-2">
          {guide.verified && <VerifiedChip />}
          {guide.draft && <DraftChip />}
        </span>
      </div>

      <div className="mb-4 empty:hidden">
        <GuideChips guide={guide} />
      </div>

      <h2 className="mb-3 text-xl font-semibold leading-tight tracking-tight text-white transition-colors duration-200 group-hover:text-violet-300 md:text-2xl">
        {/* The stretched ::after makes the whole card the link target. */}
        <Link
          href={`/build-guides/${guide.slug}`}
          className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-violet-400"
        >
          {guide.title}
        </Link>
      </h2>

      <p className="mb-6 line-clamp-4 text-base leading-relaxed text-ks-muted">{guide.description}</p>

      <div className="mt-auto flex flex-col gap-5">
        <GuideTags tags={guide.tags} />
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-ks-accent transition-all duration-200 group-hover:gap-3">
          Start building
          <ArrowRight aria-hidden className="h-4 w-4" />
        </span>
      </div>
    </article>
  );
}

export default function BuildGuidesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 pb-28">
      <section className="pb-12 pt-16 md:pb-16 md:pt-20">
        <h1 className="max-w-3xl text-4xl font-medium leading-[1.1] tracking-tight md:text-5xl">
          Build it yourself, one step at a time
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ks-muted">
          Hands-on, step-by-step guides for building with kagent and Agent Substrate.
        </p>
      </section>

      {buildGuides.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
          {buildGuides.map((guide, index) => (
            <GuideCard key={guide.slug} guide={guide} index={index} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-ks-line bg-ks-card px-6 py-14 text-center">
          <h2 className="text-2xl font-medium tracking-tight">The first build guides are on their way</h2>
          <p className="mx-auto mt-3 max-w-xl leading-relaxed text-ks-muted">
            Until they land, the docs walk you through running your first agent.
          </p>
          <a href={START} className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-white/90">
            Run your first agent
            <ArrowRight aria-hidden className="h-4 w-4" />
          </a>
        </div>
      )}
    </div>
  );
}
