import type React from "react";
import { AlertCircle, AlertTriangle, Info, Lightbulb, MessageSquareWarning } from "lucide-react";

const KINDS = {
  note: { label: "Note", Icon: Info, box: "border-blue-500/60 bg-blue-500/[0.07]", accent: "text-blue-300" },
  tip: { label: "Tip", Icon: Lightbulb, box: "border-green-500/60 bg-green-500/[0.07]", accent: "text-green-300" },
  important: { label: "Important", Icon: MessageSquareWarning, box: "border-violet-500/60 bg-violet-500/[0.08]", accent: "text-violet-300" },
  warning: { label: "Warning", Icon: AlertTriangle, box: "border-amber-500/60 bg-amber-500/[0.07]", accent: "text-amber-300" },
  caution: { label: "Caution", Icon: AlertCircle, box: "border-rose-500/60 bg-rose-500/[0.07]", accent: "text-rose-300" },
} as const;

type Props = React.BlockquoteHTMLAttributes<HTMLQuoteElement> & { "data-callout"?: string };

/*
 * The blockquote of a build guide. A GitHub-style alert (`> [!WARNING]`), which
 * scripts/remark-github-alerts.mjs marks with data-callout, is drawn as a
 * callout; any other blockquote stays a quote.
 */
export function GuideBlockquote({ children, "data-callout": callout, ...props }: Props) {
  const kind = callout && callout in KINDS ? KINDS[callout as keyof typeof KINDS] : null;
  if (!kind) return <blockquote {...props}>{children}</blockquote>;

  return (
    <div role="note" className={`not-prose my-6 rounded-lg border-l-4 px-5 py-4 ${kind.box}`}>
      <div className={`mb-2 flex items-center gap-2 text-sm font-semibold ${kind.accent}`}>
        <kind.Icon aria-hidden className="h-4 w-4" />
        {kind.label}
      </div>
      <div className="[&>*:last-child]:mb-0">{children}</div>
    </div>
  );
}
