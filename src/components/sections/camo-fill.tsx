"use client";

import { useMemo } from "react";

import { useEquippedCamo } from "@/components/camo/camo-shell";
import { DitherCamo } from "@/components/camo/dither-camo";
import { hoverWarp } from "@/components/camo/warp";

/** Fills its parent with a still frame of the equipped camo, reseeded so each use differs. It warps on hover. */
export function CamoFill({ seed }: { seed: number }) {
  const equipped = useEquippedCamo();
  // DitherCamo rebuilds its canvas when `camo` changes identity, so keep it stable.
  const camo = useMemo(() => ({ ...equipped, seed }), [equipped, seed]);

  return <DitherCamo camo={camo} cell={2} fade={0} speed={0} warp={hoverWarp} />;
}
