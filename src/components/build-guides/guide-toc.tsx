"use client";

import { useEffect, useState } from "react";
import type { BuildGuideHeading } from "@/lib/build-guides";

/* The "On this page" list beside a guide. It marks the section being read, and keeps that entry in view when the list is long. */
export function GuideToc({ headings }: { headings: BuildGuideHeading[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const targets = headings.map((h) => document.getElementById(h.id)).filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;

    // The section being read is the last heading that has passed the top of the window.
    const update = () => {
      const passed = targets.filter((el) => el.getBoundingClientRect().top <= 120);
      setActive((passed.at(-1) ?? targets[0]).id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [headings]);

  useEffect(() => {
    if (!active) return;
    document.querySelector(`[data-toc-link="${CSS.escape(active)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <nav aria-label="On this page" className="sticky top-8 flex max-h-[calc(100vh-4rem)] flex-col">
      <div className="font-geistmono text-xs uppercase tracking-[0.2em] text-white/50">On this page</div>
      <ul className="mt-4 space-y-2 overflow-y-auto border-l border-ks-line pb-1 text-sm [scrollbar-width:thin]">
        {headings.map((heading) => {
          const on = heading.id === active;
          return (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                data-toc-link={heading.id}
                aria-current={on ? "location" : undefined}
                className={`-ml-px block border-l transition ${heading.level > 2 ? "pl-7 text-[13px]" : "pl-4"} ${
                  on ? "border-violet-400 text-white" : "border-transparent text-ks-muted hover:border-violet-400/60 hover:text-white"
                }`}
              >
                {heading.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
