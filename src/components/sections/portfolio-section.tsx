"use client";

import { Tabs } from "@base-ui/react/tabs";
import { ArrowUpRight, Check } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";

import { Section } from "@/components/section";
import dorkingShot from "@/images/portfolio/dorking-self-store.png";
import pcConfiguratorShot from "@/images/portfolio/pc-configurator.png";
import redhillShot from "@/images/portfolio/redhill-self-store.png";
import storeShot from "@/images/portfolio/wired2fire-store.png";

import { CamoFill } from "./camo-fill";

type Project = {
  id: string;
  name: string;
  /** The short line under the name on the card. */
  kind: string;
  /** Bare domain. Internal tools have none. */
  domain?: string;
  blurb: string;
  stack: string;
  /** A 16:10 screenshot. Without one the preview shows the equipped camo at `seed`. */
  shot?: StaticImageData;
  seed: number;
};

// TODO(dan): check the blurbs and stacks. Only the PC Configurator copy comes from the design.
// TODO(dan): screenshots for the Helpdesk, Dandroid and UES Backend, which still fall back to camo.
const projects = [
  {
    id: "store",
    name: "Wired2Fire Store",
    kind: "Next.js",
    domain: "wired2fire.co.uk",
    blurb:
      "The storefront, rebuilt off WooCommerce as a Next.js monorepo. Odoo owns the products, stock and orders, and the site reads them from its own cache so pages stay fast.",
    stack: "Next.js 15 · Supabase · Odoo",
    shot: storeShot,
    seed: 3,
  },
  {
    id: "configurator",
    name: "PC Configurator",
    kind: "Next.js + Odoo",
    domain: "wired2fire.co.uk",
    blurb:
      "Pick a base PC and swap the parts. Odoo checks every choice for compatibility and sets the final price server side, so the build on screen is one the workshop can make.",
    stack: "Next.js 15 · Odoo",
    shot: pcConfiguratorShot,
    seed: 11,
  },
  {
    id: "helpdesk",
    name: "W2F Helpdesk",
    kind: "Microsoft 365",
    blurb:
      "An in-house helpdesk that replaced the shared inbox. Mail arrives in Microsoft 365 mailboxes and becomes tickets the team can assign and follow up.",
    stack: "Microsoft 365",
    seed: 19,
  },
  {
    id: "dandroid",
    name: "Dandroid",
    kind: "Teams bot",
    blurb: "A bot in Teams that answers sales and stock questions straight from Odoo, so nobody has to open the ERP to check.",
    stack: "Microsoft Teams · Odoo",
    seed: 27,
  },
  {
    id: "dorking",
    name: "Dorking Self Store",
    kind: "Storage site",
    domain: "dorkingselfstore.co.uk",
    blurb: "The Dorking storage site, with unit sizes, prices and free units pulled live from the backend.",
    stack: "Next.js 16",
    shot: dorkingShot,
    seed: 35,
  },
  {
    id: "redhill",
    name: "Redhill Self Store",
    kind: "Storage site",
    domain: "redhillselfstore.co.uk",
    blurb: "The Dorking site rebranded for Redhill, with its own catalogue and local area pages.",
    stack: "Next.js 16",
    shot: redhillShot,
    seed: 41,
  },
  {
    id: "ues-backend",
    name: "UES Backend",
    kind: "Bookings + payments",
    blurb:
      "The management backend behind both storage sites. Units, customers and online booking, with card payments and direct debits kept separate for each company.",
    stack: "Next.js 16 · Supabase · Stripe · GoCardless",
    seed: 47,
  },
] as const satisfies readonly Project[];

type ProjectId = (typeof projects)[number]["id"];

export function PortfolioSection() {
  const [activeId, setActiveId] = useState<ProjectId>(projects[0].id);
  const activeIndex = projects.findIndex((project) => project.id === activeId);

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
          if (next) setActiveId(next.id);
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
        {project.shot ? (
          <Image
            src={project.shot}
            alt={`${project.name} screenshot`}
            fill
            sizes="(min-width: 650px) 600px, 100vw"
            placeholder="blur"
            className="object-cover"
          />
        ) : (
          <CamoFill seed={project.seed} />
        )}
      </div>
      <div className="flex flex-col gap-2 px-4.5 pt-4 pb-4.5 animate-fade-in motion-safe:animate-rise">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-[15px] leading-[1.4] font-medium">{project.name}</h3>
          {project.domain && (
            <a
              href={`https://${project.domain}`}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-1 text-label text-muted-foreground transition-colors hover:text-foreground"
            >
              {project.domain}
              <ArrowUpRight
                aria-hidden
                className="size-3.25 transition-transform duration-200 ease-out-quint motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
              />
            </a>
          )}
        </div>
        <p className="text-sm/[1.6] text-muted-foreground">{project.blurb}</p>
        <p className="font-mono text-caption text-faint">{project.stack}</p>
      </div>
    </>
  );
}
