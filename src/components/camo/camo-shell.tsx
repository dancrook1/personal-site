"use client";

import { createContext, use, useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

import { getUnlocks, getVisitCamo, starterUnlocks, subscribeUnlocks, unlockCamo } from "@/lib/camo-unlocks";
import { camos, type CamoId, type ChallengeCamoId, type SiteCamo } from "@/lib/camos";

import { CamoPicker } from "./camo-picker";
import { DitherCamo } from "./dither-camo";
import { UnlockToast } from "./unlock-toast";
import { hoverWarp } from "./warp";

const EquippedCamoContext = createContext<SiteCamo | null>(null);
const UnlockCamoContext = createContext<((id: ChallengeCamoId) => void) | null>(null);

/** The camo the visitor has equipped. Only works inside CamoShell. */
export function useEquippedCamo(): SiteCamo {
  const camo = use(EquippedCamoContext);
  if (!camo) throw new Error("useEquippedCamo must be used inside CamoShell");
  return camo;
}

/** Completes a camo challenge. Calling it again for an unlocked camo does nothing. Only works inside CamoShell. */
export function useUnlockCamo(): (id: ChallengeCamoId) => void {
  const unlock = use(UnlockCamoContext);
  if (!unlock) throw new Error("useUnlockCamo must be used inside CamoShell");
  return unlock;
}

const noSubscribe = () => () => {};
// The server can't know what's unlocked, so it renders the design's starting camo.
const serverCamo = (): CamoId => "woodland";
const camoById = (id: CamoId) => camos.find((camo) => camo.id === id) ?? camos[0];

type Direction = "up" | "down" | "left" | "right";

// The Konami code's arrows. B and A are left off, so typing the full code still unlocks, at the last arrow.
const konamiCode: readonly Direction[] = ["up", "up", "down", "down", "left", "right", "left", "right"];

const keyInputs = new Map<string, Direction>([
  ["ArrowUp", "up"],
  ["ArrowDown", "down"],
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
]);

/** A finger that moves 30px or more is a swipe. Anything shorter counts for nothing. */
function touchInput(dx: number, dy: number): Direction | undefined {
  if (Math.hypot(dx, dy) < 30) return undefined;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}

/** Blue Tiger's challenge: the Konami code's arrows anywhere on the page, typed on a keyboard or swiped on a phone. */
function useKonamiCode(unlock: (id: ChallengeCamoId) => void) {
  useEffect(() => {
    let recent: Direction[] = [];
    const enter = (input: Direction | undefined) => {
      // Other keys and taps are ignored, so they never cost progress. A wrong arrow does.
      if (!input) return;
      recent = [...recent, input].slice(-konamiCode.length);
      if (recent.length === konamiCode.length && konamiCode.every((step, i) => step === recent[i])) unlock("blue-tiger");
    };

    const onKeyDown = (event: KeyboardEvent) => enter(keyInputs.get(event.key));

    // Swipes also scroll the page, so this reads raw touches rather than pointer events, which cancel once a scroll starts.
    let start: { x: number; y: number } | null = null;
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      start = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
    };
    const onTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (start && touch) enter(touchInput(touch.clientX - start.x, touch.clientY - start.y));
      start = null;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [unlock]);
}

/**
 * Owns the camos: which are unlocked, which is equipped, and the toast for each new unlock.
 * Paints the equipped camo behind the header, puts the picker beside `nav`, and sets --tint so
 * everything inside follows the camo's colour. Each visit starts on a random unlocked camo.
 */
export function CamoShell({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  const unlocked = useSyncExternalStore(subscribeUnlocks, getUnlocks, () => starterUnlocks);
  const visitCamo = useSyncExternalStore(noSubscribe, getVisitCamo, serverCamo);
  const [chosenId, setChosenId] = useState<CamoId | null>(null);
  const equipped = camoById(chosenId ?? visitCamo);

  // Unlocks waiting for their toast, oldest first. Finishing the set queues Gold behind the last one.
  const [toasts, setToasts] = useState<readonly CamoId[]>([]);
  const unlock = useCallback((id: ChallengeCamoId) => {
    const fresh = unlockCamo(id);
    if (fresh.length > 0) setToasts((queue) => [...queue, ...fresh]);
  }, []);
  useKonamiCode(unlock);
  const toast = toasts[0];

  return (
    // The nav sits inside the unlock context too: the compass runs Red Tiger's challenge.
    <UnlockCamoContext value={unlock}>
      {/* --tint is a registered colour (globals.css), so a new camo fades the tint in rather than snapping. */}
      <div
        className="relative isolate transition-[--tint] duration-400 ease-out-quint"
        style={{ "--tint": equipped.tint }}
      >
        <div className="absolute inset-x-0 top-0 -z-10 h-120">
          {/* Zoom 2 matches the design's header: Blue Tiger is 0.5 on its tile and 1 here. */}
          <DitherCamo camo={equipped} zoom={2} warp={hoverWarp} />
          {"light" in equipped && (
            // Not in the design: keeps white header text readable on light camos.
            <div className="absolute inset-0 bg-linear-to-b from-transparent via-background/75 via-35% to-background/85" />
          )}
        </div>

        <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-5">
          {nav}
          {/* Beside the strip from lg up. Narrower, the 600px strip runs under it, so it moves to the bottom, within thumb reach.
              CamoPicker pins its popup to this spot: move one and move the other. */}
          <div className="fixed right-5 bottom-5 lg:absolute lg:top-2.25 lg:bottom-auto">
            <CamoPicker equipped={equipped} unlocked={unlocked} onEquip={setChosenId} />
          </div>
        </div>

        {/* Always mounted, so screen readers hear each toast as it arrives. Sits 16px under the nav. */}
        <div role="status" className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-5">
          {toast && (
            <UnlockToast
              key={toast}
              camo={camoById(toast)}
              onEquip={() => setChosenId(toast)}
              onDone={() => setToasts((queue) => queue.slice(1))}
            />
          )}
        </div>

        <EquippedCamoContext value={equipped}>{children}</EquippedCamoContext>
      </div>
    </UnlockCamoContext>
  );
}
