"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { CheckIcon, ChevronDownIcon, LockIcon } from "lucide-react";

import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { FINAL_CAMO, camos, type CamoId, type SiteCamo } from "@/lib/camos";

import { DitherCamo } from "./dither-camo";
import { hoverWarp } from "./warp";

type CamoPickerProps = {
  equipped: SiteCamo;
  unlocked: ReadonlySet<CamoId>;
  onEquip: (id: CamoId) => void;
};

const tileSwatch = "relative size-18 overflow-hidden rounded-md";
// Drawn over the swatch: an inset shadow on the swatch itself would sit under the canvas.
const tileOutline = "pointer-events-none absolute inset-0 rounded-md ring-inset";

export function CamoPicker({ equipped, unlocked, onEquip }: CamoPickerProps) {
  return (
    <Popover>
      <PopoverTrigger className="group flex items-center gap-2 rounded-lg bg-hud/80 py-1.5 pr-2.5 pl-1.5 text-label text-foreground ring-1 ring-input outline-none ring-inset transition duration-150 ease-out-quint hover:ring-white/30 focus-visible:ring-ring data-popup-open:ring-white/30 motion-safe:active:scale-97">
        <span className="size-4.5 overflow-hidden rounded-sm">
          <DitherCamo camo={equipped} cell={1.5} zoom={0.4} fade={0} speed={0} />
        </span>
        {equipped.name}
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 text-muted-foreground transition-transform duration-200 ease-spring group-data-popup-open:rotate-180"
        />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-auto gap-3 rounded-xl p-3 shadow-hud ring-white/12"
      >
        <div className="flex items-center justify-between">
          <PopoverTitle className="text-label font-normal">Select camo</PopoverTitle>
          <span className="font-mono text-caption text-faint">
            {unlocked.size} of {camos.length} unlocked
          </span>
        </div>

        <RadioGroup<CamoId>
          aria-label="Camo"
          value={equipped.id}
          onValueChange={onEquip}
          className="grid grid-cols-3 gap-x-2 gap-y-3"
        >
          {camos.map((camo, i) =>
            unlocked.has(camo.id) ? (
              <Radio.Root
                key={camo.id}
                value={camo.id}
                // The popup mounts on open, so the tiles rise in one after another each time.
                style={{ animationDelay: `${i * 25}ms` }}
                className="group/tile flex w-18 flex-col gap-1.5 text-left outline-none motion-safe:animate-rise"
              >
                <span
                  className={`${tileSwatch} transition-transform duration-150 ease-out-quint motion-safe:group-hover/tile:-translate-y-0.5 motion-safe:group-active/tile:scale-95`}
                >
                  <DitherCamo camo={camo} cell={2} zoom={0.9} fade={0} speed={0} warp={hoverWarp} />
                  <span
                    aria-hidden
                    className={`${tileOutline} ring-1 ring-white/10 transition-shadow duration-150 group-focus-visible/tile:ring-2 group-focus-visible/tile:ring-foreground group-data-checked/tile:ring-2 group-data-checked/tile:ring-tint`}
                  />
                  <span
                    aria-hidden
                    className="absolute top-1.5 right-1.5 grid size-4 place-items-center bg-tint opacity-0 transition-[opacity,scale] duration-300 ease-spring group-data-checked/tile:opacity-100 motion-safe:scale-30 motion-safe:group-data-checked/tile:scale-100"
                  >
                    <CheckIcon className="size-2.75 text-background" />
                  </span>
                </span>
                <span className="text-caption text-muted-foreground transition-colors duration-150 group-data-checked/tile:text-foreground">
                  {camo.name}
                </span>
                <span className="text-tiny text-faint group-data-checked/tile:hidden">Select</span>
                <span className="hidden text-tiny text-tint group-data-checked/tile:block">
                  Equipped
                </span>
              </Radio.Root>
            ) : (
              <LockedTile key={camo.id} camo={camo} delay={i * 25} />
            ),
          )}
        </RadioGroup>
      </PopoverContent>
    </Popover>
  );
}

/** Design U9bp3Y: the camo behind a shade and a lock, with its challenge under the name. Gold stays a mystery. */
function LockedTile({ camo, delay }: { camo: SiteCamo; delay: number }) {
  const hidden = camo.id === FINAL_CAMO;
  return (
    <div style={{ animationDelay: `${delay}ms` }} className="flex w-18 flex-col gap-1.5 motion-safe:animate-rise">
      <span className={`${tileSwatch} grid place-items-center bg-muted`}>
        {!hidden && (
          <span className="absolute inset-0 opacity-35">
            <DitherCamo camo={camo} cell={2} zoom={0.9} fade={0} speed={0} />
          </span>
        )}
        <LockIcon aria-hidden className={`relative size-4 ${hidden ? "text-disabled" : "text-foreground/80"}`} />
        <span aria-hidden className={`${tileOutline} ring-1 ring-white/10`} />
      </span>
      <span className={`text-caption ${hidden ? "text-faint" : "text-muted-foreground"}`}>
        {hidden ? "???" : camo.name}
      </span>
      <span className="text-tiny text-faint">{"challenge" in camo ? camo.challenge.task : "Locked"}</span>
    </div>
  );
}
