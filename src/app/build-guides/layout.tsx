import type React from "react";
import { HOME_PALETTE, HomeFooter, HomeHeader, geistMono, geistSans } from "@/components/home/chrome";

/* Build guides share the homepage's look: its header and footer, Geist, and its dark palette. */
export default function BuildGuidesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={HOME_PALETTE}
      className={`${geistSans.variable} ${geistMono.variable} dark relative isolate flex min-h-screen flex-col overflow-x-clip bg-[#0a0a0a] font-geist text-white antialiased [color-scheme:dark]`}
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[480px] w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.22),rgba(139,92,246,0.05)_55%,transparent)]" />
      </div>
      {/* The header centers itself with auto margins; as a direct flex child it would shrink to its content. */}
      <div>
        <HomeHeader />
      </div>
      <div className="flex-1">{children}</div>
      <HomeFooter />
    </div>
  );
}
