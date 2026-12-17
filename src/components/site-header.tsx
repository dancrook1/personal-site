import { EnvelopeSimpleIcon, GithubLogoIcon, LinkedinLogoIcon } from "@phosphor-icons/react/ssr";

import { site } from "@/lib/site";

const socials = [
  { label: "GitHub", href: site.github, Icon: GithubLogoIcon },
  { label: "LinkedIn", href: site.linkedin, Icon: LinkedinLogoIcon },
  { label: "Email", href: `mailto:${site.email}`, Icon: EnvelopeSimpleIcon },
];

export function SiteHeader() {
  // The extra 1px of padding from sm up stands in for the rails the sections below carry.
  return (
    <header id="top" className="mx-auto w-full max-w-162.5 px-6 pb-14 sm:px-6.25">
      <div className="flex items-center gap-4 pt-37.5">
        <h1 className="text-display font-semibold">{site.name}</h1>
        <ul className="flex items-center gap-3 pt-1.5">
          {socials.map(({ label, href, Icon }) => (
            <li key={label}>
              <a
                href={href}
                aria-label={label}
                className="block text-muted-foreground transition duration-150 ease-out-quint hover:text-tint focus-visible:text-tint motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-92 motion-safe:active:duration-75"
              >
                <Icon aria-hidden className="size-5" />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="font-mono text-label leading-relaxed text-tint">
        {/* The plate keeps the tint readable where it lands on a camo patch of its own hue. Each wrapped line gets its own. */}
        <span className="-ml-1.5 box-decoration-clone bg-background/80 px-1.5 py-0.5">{site.role}</span>
      </p>
      <div className="flex flex-col gap-2.5 pt-7 text-body">
        <p>Hi, I&apos;m Dan. Web developer, gamer and problem solver.</p>
        <p className="text-muted-foreground">
          By day I solve problems. By night I click heads. I&apos;m super competitive and it leaks
          into my work. I want to be the best at what I do and get the best for my clients, so
          I&apos;m always looking for the next thing to improve.
        </p>
      </div>
    </header>
  );
}
