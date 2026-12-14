"use client";

import { createContext, use, useState, type ReactNode } from "react";

import { DEFAULT_CAMO, camos, type CamoId, type UnlockedCamo } from "@/lib/camos";

import { CamoPicker } from "./camo-picker";
import { DitherCamo } from "./dither-camo";

const EquippedCamoContext = createContext<UnlockedCamo | null>(null);

/** The camo the visitor has equipped. Only works inside CamoShell. */
export function useEquippedCamo(): UnlockedCamo {
  const camo = use(EquippedCamoContext);
  if (!camo) throw new Error("useEquippedCamo must be used inside CamoShell");
  return camo;
}

/**
 * Owns the equipped camo and shares it through useEquippedCamo. Paints it behind the header, puts the picker beside
 * `nav`, and sets --tint so everything inside follows the camo's colour.
 */
export function CamoShell({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  const [equippedId, setEquippedId] = useState<CamoId>(DEFAULT_CAMO);
  const equipped = camos.find((camo) => camo.id === equippedId) ?? camos[0];

  return (
    // --tint is a registered colour (globals.css), so a new camo fades the tint in rather than snapping.
    <div
      className="relative isolate transition-[--tint] duration-400 ease-out-quint"
      style={{ "--tint": equipped.tint }}
    >
      <div className="absolute inset-x-0 top-0 -z-10 h-120">
        {/* Zoom 2 matches the design's header: Blue Tiger is 0.5 on its tile and 1 here. */}
        <DitherCamo camo={equipped} zoom={2} />
        {"light" in equipped && (
          // Not in the design: keeps white header text readable on light camos.
          <div className="absolute inset-0 bg-linear-to-b from-transparent via-background/75 via-35% to-background/85" />
        )}
      </div>

      <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-5">
        {nav}
        <div className="absolute top-2.25 right-5">
          <CamoPicker equipped={equipped} onEquip={setEquippedId} />
        </div>
      </div>

      <EquippedCamoContext value={equipped}>{children}</EquippedCamoContext>
    </div>
  );
}
