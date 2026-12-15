"use client";

import { Tabs } from "@base-ui/react/tabs";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";

import { useUnlockCamo } from "@/components/camo/camo-shell";
import { Section } from "@/components/section";
import pcConfiguratorShot from "@/images/portfolio/pc-configurator.png";
import dorkingCalculatorShot from "@/images/portfolio/self-store/dorking-calculator.png";
import dorkingHomeShot from "@/images/portfolio/self-store/dorking-home.png";
import dorkingPricingShot from "@/images/portfolio/self-store/dorking-pricing.png";
import redhillHomeShot from "@/images/portfolio/self-store/redhill-home.png";
import redhillLocalShot from "@/images/portfolio/self-store/redhill-local.png";
import storeShot from "@/images/portfolio/wired2fire-store.png";

import { CamoFill } from "./camo-fill";

type Shot = {
  /** 16:10. */
  src: StaticImageData;
  /** The alt text, and the gallery's caption chip when a project has more than one shot. */
  caption: string;
};

type Project = {
  id: string;
  /** The card title. */
  name: string;
  /** The preview heading, when it differs from the card title. */
  title?: string;
  /** The short line under the name on the card. */
  kind: string;
  /** Bare domains. Internal tools have none. */
  domains: readonly string[];
  blurb: string;
  stack: string;
  /** One shot shows plain, more get gallery arrows, none falls back to the equipped camo at `seed`. */
  shots: readonly Shot[];
  seed: number;
};

// TODO(dan): check the blurbs and stacks. Only the PC Configurator copy comes from the design.
// TODO(dan): screenshots for the Helpdesk, Dandroid and UES Backend, which still fall back to camo.
const projects = [
  {
    id: "store",
    name: "Wired2Fire Store",
    kind: "Next.js",
    domains: ["wired2fire.co.uk"],
    blurb:
      "The storefront, rebuilt off WooCommerce as a Next.js monorepo. Odoo owns the products, stock and orders, and the site reads them from its own cache so pages stay fast.",
    stack: "Next.js 15 · Supabase · Odoo",
    shots: [{ src: storeShot, caption: "Wired2Fire Store homepage" }],
    seed: 3,
  },
  {
    id: "configurator",
    name: "PC Configurator",
    kind: "Next.js + Odoo",
    domains: ["wired2fire.co.uk"],
    blurb:
      "Pick a base PC and swap the parts. Odoo checks every choice for compatibility and sets the final price server side, so the build on screen is one the workshop can make.",
    stack: "Next.js 15 · Odoo",
    shots: [{ src: pcConfiguratorShot, caption: "PC Configurator, choosing case fans" }],
    seed: 11,
  },
  {
    id: "helpdesk",
    name: "W2F Helpdesk",
    kind: "Microsoft 365",
    blurb:
      "An in-house helpdesk that replaced the shared inbox. Mail arrives in Microsoft 365 mailboxes and becomes tickets the team can assign and follow up.",
    domains: [],
    stack: "Microsoft 365",
    shots: [],
    seed: 19,
  },
  {
    id: "dandroid",
    name: "Dandroid",
    kind: "Teams bot",
    blurb: "A bot in Teams that answers sales and stock questions straight from Odoo, so nobody has to open the ERP to check.",
    domains: [],
    stack: "Microsoft Teams · Odoo",
    shots: [],
    seed: 27,
  },
  {
    id: "self-store",
    name: "Dorking + Redhill",
    title: "Dorking & Redhill Self Store",
    kind: "Storage sites",
    domains: ["dorkingselfstore.co.uk", "redhillselfstore.co.uk"],
    blurb:
      "Two storage sites in Surrey on one codebase. Both pull unit sizes, prices and free units live from the UES backend, and each has its own catalogue and local area pages.",
    stack: "Next.js 16",
    shots: [
      { src: dorkingHomeShot, caption: "Dorking · Home" },
      { src: redhillHomeShot, caption: "Redhill · Home" },
      { src: dorkingPricingShot, caption: "Dorking · Units & pricing" },
      { src: redhillLocalShot, caption: "Redhill · Reigate area page" },
      { src: dorkingCalculatorShot, caption: "Dorking · Size calculator" },
    ],
    seed: 35,
  },
  {
    id: "ues-backend",
    name: "UES Backend",
    kind: "Bookings + payments",
    blurb:
      "The management backend behind both storage sites. Units, customers and online booking, with card payments and direct debits kept separate for each company.",
    domains: [],
    stack: "Next.js 16 · Supabase · Stripe · GoCardless",
    shots: [],
    seed: 47,
  },
] as const satisfies readonly Project[];

type ProjectId = (typeof projects)[number]["id"];

export function PortfolioSection() {
  const [activeId, setActiveId] = useState<ProjectId>(projects[0].id);
  const activeIndex = projects.findIndex((project) => project.id === activeId);
  // Viewing every project unlocks Autumn.
  const unlock = useUnlockCamo();
  const viewed = useRef(new Set<ProjectId>([projects[0].id]));

  return (
    <Section
      id="portfolio"
      heading="Portfolio"
      aside={
        // The selected tab already announces its position, so screen readers skip this.
        <span aria-hidden className="font-mono text-caption text-faint">
          {activeIndex + 1} of {projects.length}
        </span>
      }
    >
      <Tabs.Root
        value={activeId}
        onValueChange={(value) => {
          const next = projects.find((project) => project.id === value);
          if (!next) return;
          setActiveId(next.id);
          viewed.current.add(next.id);
          if (viewed.current.size === projects.length) unlock("autumn");
        }}
        className="flex flex-col gap-5"
      >
        <Tabs.List activateOnFocus aria-label="Projects" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {projects.map((project) => (
            <Tabs.Tab
              key={project.id}
              value={project.id}
              // The design strokes the selected card at 2px inside, so the inset ring doubles the border without moving anything.
              className="group flex flex-col gap-0.75 border border-white/10 bg-popover px-3 py-2.5 text-left transition duration-150 ease-out-quint not-data-active:hover:border-white/20 motion-safe:not-data-active:hover:-translate-y-px motion-safe:active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 data-active:border-tint data-active:bg-tint/8 data-active:inset-ring data-active:inset-ring-tint"
            >
              <span className="text-label text-muted-foreground transition-colors group-hover:text-foreground group-data-active:font-medium group-data-active:text-foreground">
                {project.name}
              </span>
              <span className="flex h-4 items-center justify-between gap-2">
                <span className="truncate text-tiny text-faint transition-colors duration-150 group-data-active:text-tint">{project.kind}</span>
                <span
                  aria-hidden
                  className="grid size-3.5 shrink-0 place-items-center bg-tint opacity-0 transition-[opacity,scale] duration-300 ease-spring group-data-active:opacity-100 motion-safe:scale-30 motion-safe:group-data-active:scale-100"
                >
                  <Check className="size-2.5 text-background" strokeWidth={3} />
                </span>
              </span>
            </Tabs.Tab>
          ))}
        </Tabs.List>

        {projects.map((project) => (
          <Tabs.Panel key={project.id} value={project.id} className="overflow-hidden border border-white/10 bg-popover">
            <ProjectPreview project={project} />
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </Section>
  );
}

function ProjectPreview({ project }: { project: Project }) {
  return (
    <>
      {/* Panels mount when their tab opens, so these play on every switch. */}
      <div className="relative aspect-8/5 animate-fade-in border-b border-white/10">
        <ProjectShots project={project} />
      </div>
      <div className="flex flex-col gap-2 px-4.5 pt-4 pb-4.5 animate-fade-in motion-safe:animate-rise">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h3 className="text-[15px] leading-[1.4] font-medium">{project.title ?? project.name}</h3>
          {project.domains.length > 0 && (
            <ul className="flex flex-wrap gap-x-3.5">
              {project.domains.map((domain) => (
                <li key={domain}>
                  <a
                    href={`https://${domain}`}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center gap-1 text-label text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {domain}
                    <ArrowUpRight
                      aria-hidden
                      className="size-3.25 transition-transform duration-200 ease-out-quint motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="text-sm/[1.6] text-muted-foreground">{project.blurb}</p>
        <p className="font-mono text-caption text-faint">{project.stack}</p>
      </div>
    </>
  );
}

const shotSizes = "(min-width: 650px) 600px, 100vw";
const overlay = "border border-white/10 bg-background/85";

/** The preview image. Panels remount on every tab switch, so the gallery always opens on its first shot. */
function ProjectShots({ project }: { project: Project }) {
  const [index, setIndex] = useState(0);
  const { shots } = project;
  const shot = shots[index];

  if (!shot) return <CamoFill seed={project.seed} />;

  const image = (
    // Keyed by index so each new shot fades in rather than swapping in place.
    <Image key={index} src={shot.src} alt={shot.caption} fill sizes={shotSizes} placeholder="blur" className="animate-fade-in object-cover" />
  );
  if (shots.length === 1) return image;

  const step = (by: number) => setIndex((index + by + shots.length) % shots.length);

  return (
    <>
      {image}
      <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
        <span aria-live="polite" className={`${overlay} px-2.25 py-1.25 text-caption`}>
          {shot.caption}
        </span>
        <div className="flex items-center gap-1">
          {/* The caption already says where you are, so phones drop the counter to fit. */}
          <span aria-hidden className={`${overlay} hidden px-2.25 py-1.25 font-mono text-caption text-muted-foreground sm:block`}>
            {index + 1} / {shots.length}
          </span>
          {(
            [
              { by: -1, label: "Previous screenshot", Icon: ChevronLeft },
              { by: 1, label: "Next screenshot", Icon: ChevronRight },
            ] as const
          ).map(({ by, label, Icon }) => (
            <button
              key={by}
              type="button"
              aria-label={label}
              onClick={() => step(by)}
              className={`${overlay} grid size-7 place-items-center text-foreground transition duration-150 ease-out-quint hover:bg-popover motion-safe:active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2`}
            >
              <Icon aria-hidden className="size-3.5" />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
