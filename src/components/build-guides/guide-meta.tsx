import { Clock } from "lucide-react";
import type { BuildGuide, BuildGuideLevel } from "@/lib/build-guides";

const LEVEL: Record<BuildGuideLevel, string> = {
  Beginner: "bg-green-500/15 text-green-300",
  Intermediate: "bg-amber-500/15 text-amber-300",
  Advanced: "bg-rose-500/15 text-rose-300",
};

export function DraftChip() {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-dashed border-white/25 px-3 py-1 text-xs font-medium text-white/60">
      Draft · local only
    </span>
  );
}

/* The level and time chips shown on a guide's card and at the top of its page. */
export function GuideChips({ guide, showDraft = false }: { guide: BuildGuide; showDraft?: boolean }) {
  if (!guide.level && !guide.duration && !(showDraft && guide.draft)) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {guide.level && (
        <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${LEVEL[guide.level]}`}>
          {guide.level}
        </span>
      )}
      {guide.duration && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ks-line px-3 py-1 text-xs font-medium text-white/70">
          <Clock aria-hidden className="h-3.5 w-3.5" />
          {guide.duration}
        </span>
      )}
      {showDraft && guide.draft && <DraftChip />}
    </div>
  );
}

export function GuideTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 font-geistmono text-xs text-white/45">
      {tags.map((tag) => (
        <li key={tag}>#{tag}</li>
      ))}
    </ul>
  );
}
