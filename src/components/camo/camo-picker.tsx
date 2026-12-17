"use client";

import { CheckIcon, ChevronDownIcon, LockIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { FINAL_CAMO, camos, type CamoId, type SiteCamo } from "@/lib/camos";

import { DitherCamo } from "./dither-camo";
import { hoverWarp } from "./warp";

type CamoPickerProps = {
  equipped: SiteCamo;
  unlocked: ReadonlySet<CamoId>;
  onEquip: (id: CamoId) => void;
};

const POPUP_ID = "camo-picker";

const tileSwatch = "relative size-18 overflow-hidden rounded-md";
// Drawn over the swatch: an inset shadow on the swatch itself would sit under the canvas.
const tileOutline = "pointer-events-none absolute inset-0 rounded-md ring-inset";

/**
 * The camo button and its popup. The popup is a native popover, so the browser handles light dismiss,
 * Escape and returning focus. It sits in the top layer, pinned 8px from the button, which CamoShell fixes
 * 20px from the right: 25px from the top from lg up, where the 30px button needs top-16, and 20px from the
 * bottom below lg, where the 44px button needs bottom-18 and the popup opens upwards.
 */
export function CamoPicker({ equipped, unlocked, onEquip }: CamoPickerProps) {
  // Tiles only exist while the popup is open, so each opening plays their rise and a closed picker holds no canvases.
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  // popovertarget works before hydration, so a tap that early opens the popup with no one listening.
  useEffect(() => {
    if (popupRef.current?.matches(":popover-open")) setOpen(true);
  }, []);

  return (
    <>
      <button
        type="button"
        popoverTarget={POPUP_ID}
        aria-expanded={open}
        data-open={open || undefined}
        className="group flex items-center gap-2 rounded-lg bg-hud/80 py-1.5 pr-2.5 pl-1.5 max-lg:bg-popover/92 max-lg:py-2.5 max-lg:pr-3.5 max-lg:pl-2.5 max-lg:shadow-hud text-label text-foreground ring-1 ring-input outline-none ring-inset transition duration-150 ease-out-quint hover:ring-white/30 focus-visible:ring-ring data-open:ring-white/30 motion-safe:active:scale-97"
      >
        <span className="size-4.5 overflow-hidden rounded-sm max-lg:size-6">
          <DitherCamo camo={equipped} cell={1.5} zoom={0.4} fade={0} speed={0} />
        </span>
        {equipped.name}
        <ChevronDownIcon
          aria-hidden
          // Points at the popup: down from lg up, up below it.
          className="size-3.5 text-muted-foreground transition-transform duration-200 ease-spring group-data-open:rotate-180 max-lg:-scale-y-100"
        />
      </button>

      <div
        ref={popupRef}
        id={POPUP_ID}
        popover="auto"
        role="dialog"
        aria-labelledby={`${POPUP_ID}-title`}
        // Tiles mount before the popup shows, then the equipped one takes focus, as a dialog's first control should.
        // They unmount only once it has hidden: the browser hands focus back to the button first, and only
        // while focus is still inside the popup.
        onBeforeToggle={(event) => {
          if (event.newState === "open") setOpen(true);
        }}
        onToggle={(event) => {
          if (event.newState === "open") popupRef.current?.querySelector<HTMLElement>("input:checked")?.focus();
          else setOpen(false);
        }}
        className="fixed inset-auto top-16 right-5 m-0 origin-top-right flex-col max-lg:top-auto max-lg:bottom-18 max-lg:origin-bottom-right max-lg:[--pop-y:8px] gap-3 bg-popover p-3 text-popover-foreground shadow-hud ring-1 ring-white/12 ring-inset open:flex motion-safe:animate-pop motion-reduce:animate-fade-in"
      >
        <div className="flex items-center justify-between">
          <h2 id={`${POPUP_ID}-title`} className="text-label">
            Select camo
          </h2>
          <span className="font-mono text-caption text-faint">
            {unlocked.size} of {camos.length} unlocked
          </span>
        </div>

        {open && (
          <div role="radiogroup" aria-label="Camo" className="grid grid-cols-3 gap-x-2 gap-y-3">
            {camos.map((camo, i) =>
              unlocked.has(camo.id) ? (
                <CamoTile
                  key={camo.id}
                  camo={camo}
                  equipped={camo.id === equipped.id}
                  delay={i * 25}
                  onEquip={() => onEquip(camo.id)}
                />
              ) : (
                <LockedTile key={camo.id} camo={camo} delay={i * 25} />
              ),
            )}
          </div>
        )}
      </div>
    </>
  );
}

type CamoTileProps = { camo: SiteCamo; equipped: boolean; delay: number; onEquip: () => void };

/** An unlocked camo. A native radio, so arrow keys step through the set and equip as they go. */
function CamoTile({ camo, equipped, delay, onEquip }: CamoTileProps) {
  return (
    <label
      style={{ animationDelay: `${delay}ms` }}
      className="group/tile flex w-18 flex-col gap-1.5 motion-safe:animate-rise"
    >
      <input type="radio" name="camo" value={camo.id} checked={equipped} onChange={onEquip} className="sr-only" />
      <span
        className={`${tileSwatch} transition-transform duration-150 ease-out-quint motion-safe:group-hover/tile:-translate-y-0.5 motion-safe:group-active/tile:scale-95`}
      >
        <DitherCamo camo={camo} cell={2} zoom={0.9} fade={0} speed={0} warp={hoverWarp} />
        <span
          aria-hidden
          className={`${tileOutline} ring-1 ring-white/10 transition-shadow duration-150 group-has-checked/tile:ring-2 group-has-checked/tile:ring-tint group-has-focus-visible/tile:ring-2 group-has-focus-visible/tile:ring-foreground`}
        />
        <span
          aria-hidden
          className="absolute top-1.5 right-1.5 grid size-4 place-items-center bg-tint opacity-0 transition-[opacity,scale] duration-300 ease-spring group-has-checked/tile:opacity-100 motion-safe:scale-30 motion-safe:group-has-checked/tile:scale-100"
        >
          <CheckIcon className="size-2.75 text-background" />
        </span>
      </span>
      <span className="text-caption text-muted-foreground transition-colors duration-150 group-has-checked/tile:text-foreground">
        {camo.name}
      </span>
      {/* The radio already says whether it is checked. */}
      <span aria-hidden className="text-tiny text-faint group-has-checked/tile:hidden">
        Select
      </span>
      <span aria-hidden className="hidden text-tiny text-tint group-has-checked/tile:block">
        Equipped
      </span>
    </label>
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
