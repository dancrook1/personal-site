import type { ReactNode } from "react";

import type { SectionId } from "@/lib/sections";
import { cn } from "@/lib/utils";

/** A full-width band with a hairline above it. The content sits in the centred column, which carries the side rails. */
export function Section({
  id,
  heading,
  aside,
  className,
  children,
}: {
  id: SectionId;
  heading: string;
  /** Sits at the right end of the heading row. */
  aside?: ReactNode;
  /** Overrides the gap between heading and content, which defaults to 20px. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="border-t">
      <div className={cn("mx-auto flex w-full max-w-162.5 flex-col gap-5 px-6 py-11 sm:border-x", className)}>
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
