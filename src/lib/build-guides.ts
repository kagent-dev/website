import type { MDXContent } from "mdx/types";
import { guides, loaders } from "./build-guides.generated";

/*
 * Build guides live in src/buildGuides/. A guide is a folder (guide.yaml, the
 * guide as Markdown, and optionally attachments.md) or a single Markdown or MDX
 * file with YAML frontmatter. scripts/generate-build-guides.mjs turns that
 * folder into build-guides.generated.ts, which this file reads.
 */

export type BuildGuideLevel = "Beginner" | "Intermediate" | "Advanced";

export type BuildGuideHeading = { id: string; text: string; level: number };

export type BuildGuide = {
  /* The folder or file name; the guide is served at /build-guides/<slug>. */
  slug: string;
  title: string;
  description: string;
  level: BuildGuideLevel | null;
  /* Free text, such as "30 min". */
  duration: string | null;
  tags: string[];
  author: string | null;
  /* YYYY-MM-DD */
  updated: string | null;
  order: number | null;
  draft: boolean;
  /* Set by `verified: true` in the guide's metadata; shown as a "Verified" badge. */
  verified: boolean;
  /* Whether the guide has attachments, shown after it on the same page. */
  hasAttachments: boolean;
  /* The h2 and h3 headings of the guide and its attachments, for the "On this page" list. */
  headings: BuildGuideHeading[];
};

export type BuildGuideModule = { default: MDXContent };

export type BuildGuideLoaders = {
  guide: () => Promise<BuildGuideModule>;
  attachments?: () => Promise<BuildGuideModule>;
};

export const buildGuides: BuildGuide[] = guides;

export function getBuildGuide(slug: string): BuildGuide | undefined {
  return guides.find((g) => g.slug === slug);
}

export async function loadBuildGuideContent(slug: string): Promise<{ Guide: MDXContent; Attachments?: MDXContent } | undefined> {
  const load = loaders[slug];
  if (!load) return undefined;
  const [guide, attachments] = await Promise.all([load.guide(), load.attachments?.()]);
  return { Guide: guide.default, Attachments: attachments?.default };
}

/* Dates are plain YYYY-MM-DD, so format them in UTC: the server and the browser then agree. */
export function formatGuideDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}
