"use client";

import { useState } from "react";

import { DitherCamo } from "@/components/camo/dither-camo";
import { hoverWarp, type HoverWarp } from "@/components/camo/warp";
import { camos, type CamoId } from "@/lib/camos";

const sliders = [
  { key: "amount", label: "Warp amount", hint: "Peak displacement, in tile heights", min: 0, max: 0.4, step: 0.002 },
  { key: "scale", label: "Warp scale", hint: "Higher means tighter ripples", min: 0.2, max: 12, step: 0.1 },
  { key: "speed", label: "Warp speed", hint: "How fast the warp churns", min: 0, max: 2, step: 0.01 },
  { key: "focus", label: "Cursor focus", hint: "0 warps the whole tile, 1 only near the cursor", min: 0, max: 1, step: 0.01 },
  { key: "radius", label: "Cursor radius", hint: "In tile heights", min: 0.05, max: 1.5, step: 0.01 },
  { key: "ease", label: "Ease time", hint: "ms to ramp in and out", min: 0, max: 2000, step: 10 },
  { key: "drift", label: "Drift speed", hint: "Swatches only: the pattern's slide while hovered", min: 0, max: 4, step: 0.05 },
] as const satisfies readonly { key: keyof HoverWarp; label: string; hint: string; min: number; max: number; step: number }[];

const presets = {
  Site: hoverWarp,
  Medium: { amount: 0.08, scale: 3, speed: 0.2, focus: 0.6, radius: 0.4, ease: 450, drift: 0.3 },
  Liquid: { amount: 0.18, scale: 1.6, speed: 0.35, focus: 0.75, radius: 0.35, ease: 350, drift: 0.5 },
} as const satisfies Record<string, HoverWarp>;

type PresetName = keyof typeof presets;

// The sizes and settings the site uses for each camo surface.
const surfaces = {
  "Picker tile": { width: 72, height: 72, cell: 2, zoom: 0.9, fade: 0, speed: 0, radius: "rounded-md" },
  "Portfolio card": { width: 600, height: 375, cell: 2, zoom: 1, fade: 0, speed: 0, radius: "rounded-none" },
  Header: { width: 960, height: 480, cell: 3, zoom: 2, fade: 1, speed: 1, radius: "rounded-none" },
} as const;

type SurfaceName = keyof typeof surfaces;

/** Tunes the hover warp on the real DitherCamo. Paste the copied JSON over `hoverWarp` in warp.ts. */
export function WarpLab() {
  const [warp, setWarp] = useState<HoverWarp>(hoverWarp);
  const [camoId, setCamoId] = useState<CamoId>("blue-tiger");
  const [surfaceName, setSurfaceName] = useState<SurfaceName>("Portfolio card");
  const [copied, setCopied] = useState(false);

  const camo = camos.find((c) => c.id === camoId) ?? camos[0];
  const surface = surfaces[surfaceName];

  const copy = async () => {
    await navigator.clipboard.writeText(JSON.stringify(warp, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <main
      style={{ "--tint": camo.tint }}
      className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-8 p-8 lg:flex-row"
    >
      <section className="flex flex-1 flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h1 className="text-label text-foreground">Camo warp lab</h1>
          <p className="text-caption text-muted-foreground">
            Hover the camo. Swatches stay still until the cursor is over them. The header always drifts.
          </p>
        </header>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(surfaces) as SurfaceName[]).map((name) => (
            <Chip key={name} active={name === surfaceName} onClick={() => setSurfaceName(name)}>
              {name}
            </Chip>
          ))}
        </div>

        <div className="grid min-h-[440px] place-items-center rounded-xl border border-white/10 bg-black/40 p-6">
          <div
            style={{ width: surface.width, height: surface.height }}
            className={`max-w-full overflow-hidden ring-1 ring-white/10 ${surface.radius}`}
          >
            <DitherCamo
              camo={camo}
              cell={surface.cell}
              zoom={surface.zoom}
              fade={surface.fade}
              speed={surface.speed}
              warp={warp}
            />
          </div>
        </div>
      </section>

      <aside className="flex w-full flex-col gap-5 lg:w-80">
        <label className="flex flex-col gap-1.5">
          <span className="text-caption text-muted-foreground">Camo</span>
          <select
            value={camoId}
            onChange={(event) => setCamoId(event.target.value as CamoId)}
            className="rounded-md border border-white/15 bg-black/40 px-2 py-1.5 text-label text-foreground"
          >
            {camos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-caption text-muted-foreground">Presets</span>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(presets) as PresetName[]).map((name) => (
              <Chip key={name} active={false} onClick={() => setWarp(presets[name])}>
                {name}
              </Chip>
            ))}
          </div>
        </div>

        {sliders.map(({ key, label, hint, min, max, step }) => (
          <label key={key} className="flex flex-col gap-1">
            <span className="flex items-baseline justify-between">
              <span className="text-label text-foreground">{label}</span>
              <span className="font-mono text-caption text-tint tabular-nums">{warp[key]}</span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={warp[key]}
              onChange={(event) => setWarp((prev) => ({ ...prev, [key]: Number(event.target.value) }))}
              className="accent-[var(--tint)]"
            />
            <span className="text-tiny text-faint">{hint}</span>
          </label>
        ))}

        <button
          type="button"
          onClick={copy}
          className="rounded-md border border-white/15 px-3 py-2 text-label text-foreground transition-colors hover:bg-white/5"
        >
          {copied ? "Copied" : "Copy settings as JSON"}
        </button>
      </aside>
    </main>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md border px-2.5 py-1 text-caption transition-colors ${
        active ? "border-tint text-foreground" : "border-white/15 text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
