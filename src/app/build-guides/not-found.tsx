import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/* A guide URL that matches no guide. Rendered inside the build guides layout, so it keeps the header and footer. */
export default function BuildGuideNotFound() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-28 text-center">
      <div className="font-geistmono text-xs uppercase tracking-[0.2em] text-violet-300">404</div>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">There is no build guide at this address</h1>
      <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-ks-muted">It may have been renamed or removed.</p>
      <Link href="/build-guides" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-white/90">
        <ArrowLeft aria-hidden className="h-4 w-4" />
        All build guides
      </Link>
    </div>
  );
}
