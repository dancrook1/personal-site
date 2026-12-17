import { site } from "@/lib/site";

// A full-width band like Section. The design strokes inside the 20px top padding, so the border takes 1px of it.
// Below lg the extra bottom padding lets the last line scroll clear of the camo button, fixed 20px up and 44px tall.
export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-162.5 flex-wrap gap-2.5 px-6 pt-4.75 pb-6 max-lg:pb-20 sm:border-x text-label leading-relaxed">
        <p className="whitespace-pre-wrap text-faint">
          {`${site.name}  ·  ${site.location}  ·  camo dithered in the style of`}
        </p>
        <a href={site.dithercn} className="link-underline text-muted-foreground hover:text-foreground">
          dithercn
        </a>
      </div>
    </footer>
  );
}
