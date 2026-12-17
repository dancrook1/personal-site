import type { ReactNode } from "react";

import type { SectionId } from "@/lib/sections";

/** A full-width band with a hairline above it. The content sits in the centred column, which carries the side rails. */
export function Section({
  id,
  heading,
  aside,
  gap = "gap-5",
  children,
}: {
  id: SectionId;
  heading: string;
  /** Sits at the right end of the heading row. */
  aside?: ReactNode;
  /** The gap between heading and content. Whole class names, so Tailwind can see them. */
  gap?: "gap-5" | "gap-6.5";
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="border-t">
      <div className={`mx-auto flex w-full max-w-162.5 flex-col px-6 py-11 sm:border-x ${gap}`}>
        <div className="flex items-center justify-between gap-3.5">
          <h2 id={`${id}-heading`} className="text-label text-faint">
            {heading}
          </h2>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}
