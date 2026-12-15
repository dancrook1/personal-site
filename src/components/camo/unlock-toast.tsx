"use client";

import { useState, type AnimationEvent } from "react";

import { FINAL_CAMO, type SiteCamo } from "@/lib/camos";

import { DitherCamo } from "./dither-camo";

type UnlockToastProps = {
  camo: SiteCamo;
  onEquip: () => void;
  /** Called once the toast has left. */
  onDone: () => void;
};

/**
 * Challenge Toast (d1Q7F). A bar drains over 6 seconds, paused while the pointer is over the toast,
 * then the toast leaves. Equip leaves straight away. Key it by camo so each unlock starts fresh.
 */
export function UnlockToast({ camo, onEquip, onDone }: UnlockToastProps) {
  const [leaving, setLeaving] = useState(false);
  // Gold is Call of Duty's mastery camo.
  const eyebrow = camo.id === FINAL_CAMO ? "Mastery camo unlocked" : "Camo unlocked";

  const onAnimationEnd = (event: AnimationEvent) => {
    if (event.target === event.currentTarget && leaving) onDone();
  };

  return (
    <div
      data-leaving={leaving || undefined}
      onAnimationEnd={onAnimationEnd}
      style={{ "--tint": camo.tint }}
      className="group pointer-events-auto relative w-96 max-w-full overflow-hidden bg-popover shadow-hud ring-1 ring-white/12 ring-inset motion-safe:animate-rise motion-safe:data-leaving:animate-leave motion-reduce:data-leaving:animate-fade-out"
    >
      <div className="flex items-center gap-3.5 p-3">
        <span className="relative size-15 shrink-0 overflow-hidden">
          <DitherCamo camo={camo} cell={2} zoom={0.7} fade={0} speed={0} />
          <span aria-hidden className="pointer-events-none absolute inset-0 ring-1 ring-tint ring-inset" />
        </span>
        <p className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-mono text-tiny text-tint">{eyebrow}</span>
          <span className="text-label text-foreground">{camo.name}</span>
          {"challenge" in camo && <span className="text-caption text-faint">{camo.challenge.done}</span>}
        </p>
        <button
          type="button"
          onClick={() => {
            onEquip();
            setLeaving(true);
          }}
          className="shrink-0 bg-hud/80 px-2.5 py-1.5 text-caption text-foreground ring-1 ring-input outline-none ring-inset transition duration-150 ease-out-quint hover:ring-white/30 focus-visible:ring-ring motion-safe:active:scale-97"
        >
          Equip
        </button>
      </div>
      <span
        aria-hidden
        onAnimationEnd={() => setLeaving(true)}
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left animate-drain bg-tint group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]"
      />
    </div>
  );
}
