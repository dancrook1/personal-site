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

const stayMs = 30_000;

/** When this tab first opened the site. Kept in sessionStorage so a reload doesn't restart the clock. */
function visitStart(): number {
  const key = "camo-visit-start";
  try {
    const stored = Number(sessionStorage.getItem(key));
    if (stored > 0) return stored;
    const now = Date.now();
    sessionStorage.setItem(key, String(now));
    return now;
  } catch {
    return Date.now();
  }
}

/** The page-wide challenges: 30 seconds on the site, and the bottom of the page. */
function usePageChallenges(unlock: (id: ChallengeCamoId) => void) {
  useEffect(() => {
    const start = visitStart();
    const checkStay = () => {
      if (Date.now() - start >= stayMs) unlock("blue-tiger");
    };
    // Browsers can pause timers in hidden tabs, so coming back to the page checks again.
    const timer = setTimeout(checkStay, Math.max(0, start + stayMs - Date.now()));
    const onScroll = () => {
      const { scrollHeight } = document.documentElement;
      if (window.scrollY + window.innerHeight >= scrollHeight - 2) unlock("red-tiger");
    };
    document.addEventListener("visibilitychange", checkStay);
    window.addEventListener("focus", checkStay);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", checkStay);
      window.removeEventListener("focus", checkStay);
      window.removeEventListener("scroll", onScroll);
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
  usePageChallenges(unlock);
  const toast = toasts[0];

  return (
    // --tint is a registered colour (globals.css), so a new camo fades the tint in rather than snapping.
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
        <div className="absolute top-2.25 right-5">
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

      <UnlockCamoContext value={unlock}>
        <EquippedCamoContext value={equipped}>{children}</EquippedCamoContext>
      </UnlockCamoContext>
    </div>
  );
}
