import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { GuideBlockquote } from "@/components/build-guides/guide-callout";
import { GuideChips, GuideTags } from "@/components/build-guides/guide-meta";
import { GuideToc } from "@/components/build-guides/guide-toc";
import { formatGuideDate, getBuildGuide, loadBuildGuideContent } from "@/lib/build-guides";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = getBuildGuide(slug);
  if (!guide) return {};
  return {
    title: `${guide.title} | kagent Build Guides`,
    description: guide.description,
    ...(guide.author ? { authors: [{ name: guide.author }] } : {}),
  };
}

/*
 * The page shows the title from the guide's metadata, so a `# Title` in the guide's own text is dropped.
 * Blockquotes go through GuideBlockquote, which draws `> [!WARNING]` and the like as callouts.
 */
const GUIDE_COMPONENTS = { h1: () => null, blockquote: GuideBlockquote };

const PROSE = "prose prose-invert max-w-none lg:prose-lg prose-blockquote:border-l-4 prose-blockquote:border-primary prose-li:marker:text-muted-foreground";

export default async function BuildGuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = getBuildGuide(slug);
  const content = guide && (await loadBuildGuideContent(slug));
  if (!guide || !content) notFound();
  const { Guide, Attachments } = content;

  const byline = [guide.author && `By ${guide.author}`, guide.updated && `Updated ${formatGuideDate(guide.updated)}`].filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-6 pb-28 pt-10">
      <Link href="/build-guides" className="inline-flex items-center gap-2 text-sm text-violet-300 hover:text-violet-200">
        <ArrowLeft aria-hidden className="h-4 w-4" />
        All build guides
      </Link>

      <header className="mt-8 max-w-3xl">
        <GuideChips guide={guide} showStatus />
        <h1 className="mt-5 text-4xl font-medium leading-[1.1] tracking-tight md:text-5xl">{guide.title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-ks-muted">{guide.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ks-muted">
          {byline.map((part) => (
            <span key={part}>{part}</span>
          ))}
        </div>
        <div className="mt-4">
          <GuideTags tags={guide.tags} />
        </div>
      </header>

      <div className="mt-12 grid gap-12 border-t border-ks-line pt-12 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="min-w-0">
          <article className={PROSE}>
            <Guide components={GUIDE_COMPONENTS} />
          </article>

          {Attachments && (
            <section aria-label="Attachments" className="mt-20 border-t border-ks-line pt-12">
              <div className="mb-8 font-geistmono text-xs uppercase tracking-[0.2em] text-violet-300">Attachments</div>
              <div className={PROSE}>
                <Attachments components={GUIDE_COMPONENTS} />
              </div>
            </section>
          )}
        </div>

        {guide.headings.length > 1 && (
          <aside className="hidden lg:block">
            <GuideToc headings={guide.headings} />
          </aside>
        )}
      </div>
    </div>
  );
}
